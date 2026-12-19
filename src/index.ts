#!/usr/bin/env node
import { homedir } from "node:os";
import path from "node:path";

import * as NodeSdk from "@effect/opentelemetry/NodeSdk";
import { NodeHttpClient, NodeRuntime, NodeServices } from "@effect/platform-node";
import { BatchSpanProcessor, ConsoleSpanExporter } from "@opentelemetry/sdk-trace";
import { Effect, Layer, Option, identity } from "effect";
import { Command, Flag } from "effect/cli";
import { ProxyAgent } from "proxy-agent";

import meta from "../package.json" with { type: "json" };
import { Accounts } from "./commands/accounts.js";
import { Activities } from "./commands/activities.js";
import { Assignments } from "./commands/assignments/index.js";
import { Chapters } from "./commands/chapters.js";
import { Courses } from "./commands/courses.js";
import { Exams } from "./commands/exams.js";
import { Materials } from "./commands/materials.js";
import { Notices } from "./commands/notices.js";
import { Problems } from "./commands/problems.js";
import { AppConfig, type Provider } from "./services/config/index.js";
import { AppContext } from "./services/context/index.js";
import { FeatureLayer } from "./services/features/index.js";
import { ChaoxingApi, DefaultChaoxingUrl, EducoderApi } from "./services/providers/index.js";

const DefaultEducoderUrl = "https://data.educoder.net" as const;
const ProviderChoices = ["educoder", "chaoxing"] as const;

const inferProvider = (url: string | undefined): Provider =>
  url !== undefined && url.includes("chaoxing.com") ? "chaoxing" : "educoder";

const defaultUrlForProvider = (provider: Provider): string =>
  provider === "chaoxing" ? DefaultChaoxingUrl : DefaultEducoderUrl;

const OpenEdu = Command.make("openedu").pipe(
  Command.withDescription("Run authenticated Educoder and Chaoxing workflows from a local CLI."),
  Command.withAlias("o"),
  Command.withSharedFlags({
    provider: Flag.Literals("provider", ProviderChoices).pipe(
      Flag.withDescription("Target platform: educoder or chaoxing. Defaults to the saved account provider."),
      Flag.withAlias("P"),
      Flag.optional,
    ),
    url: Flag.String("url").pipe(
      Flag.withDescription(
        "Platform base URL to call. Defaults to the selected account URL, then the provider default.",
      ),
      Flag.optional,
    ),
    account: Flag.String("account").pipe(
      Flag.withDescription('Choose the saved user for this command, e.g. --account lab. Defaults to "default".'),
      Flag.withDefault("default"),
    ),
    config: Flag.Path("config").pipe(
      Flag.withDescription("Path to the local openedu config directory."),
      Flag.withDefault(path.join(homedir(), ".config", meta.name)),
    ),
    otel: Flag.Boolean("otel").pipe(
      Flag.withDescription("Print OpenTelemetry spans to the console."),
      Flag.withDefault(false),
    ),
  }),
  Command.withSubcommands([Accounts, Courses, Assignments, Exams, Notices, Materials, Activities, Chapters, Problems]),
  Command.provide(({ provider: providerFlag, url, account, config: configDir, otel }) =>
    Layer.unwrap(
      Effect.gen(function* () {
        const config = yield* AppConfig.use(({ read }) => read);
        const savedAccount = config.account[account];
        const explicitUrl = Option.getOrUndefined(url);
        const resolvedProvider = Option.match(providerFlag, {
          onNone: () => savedAccount?.provider ?? inferProvider(explicitUrl),
          onSome: identity,
        });
        const resolvedUrl = explicitUrl ?? savedAccount?.url.href ?? defaultUrlForProvider(resolvedProvider);

        const educoder = yield* EducoderApi.make({
          url: resolvedProvider === "educoder" ? resolvedUrl : DefaultEducoderUrl,
          account,
          config,
        });
        const chaoxing = yield* ChaoxingApi.make({
          url: resolvedProvider === "chaoxing" ? resolvedUrl : DefaultChaoxingUrl,
          account,
          config,
        });
        const educoderUser = yield* Effect.cached(educoder.User.getInfo());
        const chaoxingUser = yield* Effect.cached(chaoxing.getUserInfo);

        return FeatureLayer.pipe(
          Layer.provideMerge(
            Layer.mergeAll(
              Layer.succeed(EducoderApi, educoder),
              Layer.succeed(ChaoxingApi, chaoxing),
              Layer.succeed(AppContext, {
                provider: resolvedProvider,
                url: resolvedUrl,
                account,
                config,
                educoderUser,
                chaoxingUser,
              }),
            ),
          ),
        );
      }),
    ).pipe(
      Layer.provideMerge(AppConfig.layer(configDir)),
      otel
        ? Layer.provideMerge(
            NodeSdk.layer(() => ({
              spanProcessor: new BatchSpanProcessor({ exporter: new ConsoleSpanExporter() }),
            })),
          )
        : identity,
    ),
  ),
);

const program = Command.run(OpenEdu, { version: meta.version });

const NodeLayer = Layer.mergeAll(
  NodeServices.layer,
  NodeHttpClient.layerNodeHttpNoAgent.pipe(
    Layer.provideMerge(Layer.effect(NodeHttpClient.HttpAgent, NodeHttpClient.makeAgent(new ProxyAgent()))),
  ),
);

program.pipe(Effect.withSpan("openedu"), Effect.provide(NodeLayer), NodeRuntime.runMain);
