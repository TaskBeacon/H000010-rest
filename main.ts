import {
  BlockUnit,
  StimBank,
  SubInfo,
  TaskSettings,
  TrialBuilder,
  count_down,
  mountTaskApp,
  preloadPsyflowAudio,
  next_trial_id,
  parsePsyflowConfig,
  reset_trial_counter,
  type CompiledTrial,
  type Resolvable,
  type StimRef,
  type StimSpec
} from "psyflow-web";

import configText from "./config/config.yaml?raw";
import { run_trial } from "./src/run_trial";
import { generate_rest_conditions } from "./src/utils";

function buildWaitTrial(
  meta: { trial_id: string; condition: string; trial_index: number },
  blockId: string | null,
  unitLabel: string,
  stimInputs: Array<Resolvable<StimRef | StimSpec | null>>,
  minWait: number
): CompiledTrial {
  const trial = new TrialBuilder({
    trial_id: meta.trial_id,
    block_id: blockId,
    trial_index: meta.trial_index,
    condition: meta.condition
  });
  trial.unit(unitLabel).addStim(...stimInputs).waitAndContinue({ keys: ["space"], min_wait: minWait });
  return trial.excludeFromReduced().build();
}

export async function run(root: HTMLElement): Promise<void> {
  const parsed = parsePsyflowConfig(configText, import.meta.url);
  const settings = TaskSettings.from_dict(parsed.task_config);
  if (settings.voice_enabled) {
    const voices = ["general_instruction_voice", "EC_instruction_voice", "EO_instruction_voice", "good_bye_voice"].map(id => {
      const voice = parsed.stim_config[id];
      if (voice?.type !== "sound") throw new Error("Missing rest prompt " + id);
      voice.file = new URL(`./assets/${id}.mp3`, import.meta.url).href;
      return voice;
    });
    await preloadPsyflowAudio(voices);
  }
  const subInfo = new SubInfo(parsed.subform_config);
  const stimBank = new StimBank(parsed.stim_config);

  settings.triggers = parsed.trigger_config;

  await mountTaskApp({
    root,
    task_id: "H000010-rest",
    task_name: "Resting-state Task (EC+EO)",
    task_description: "Alternating eyes-closed and eyes-open rest.",
    settings,
    subInfo,
    stimBank,
    buildTrials: (): CompiledTrial[] => {
      reset_trial_counter();
      const compiledTrials: CompiledTrial[] = [];
      const totalBlocks = Math.max(1, Number(settings.total_blocks ?? 1));

      const generalInstructionInputs: Array<Resolvable<StimRef | StimSpec | null>> = [
        stimBank.get("general_instruction")
      ];
      if (settings.voice_enabled) {
        generalInstructionInputs.push(stimBank.get("general_instruction_voice"));
      }
      compiledTrials.push(
        buildWaitTrial(
          { trial_id: "general_instruction", condition: "instruction", trial_index: -1 },
          null,
          "instruction",
          generalInstructionInputs, Number(settings.intro_min_wait)
        )
      );

      for (let blockIndex = 0; blockIndex < totalBlocks; blockIndex += 1) {
        const blockId = `block_${blockIndex}`;
        compiledTrials.push(
          ...count_down({
            seconds: 3,
            block_id: blockId,
            trial_id_prefix: `countdown_${blockId}`
          }).map(trial => ({ ...trial, exclude_from_reduced: true }))
        );

        const block = new BlockUnit({
          block_id: blockId,
          block_idx: blockIndex,
          settings
        }).generate_conditions({
          func: generate_rest_conditions
        });

        block.conditions.forEach((condition, trialIndex) => {
          const trial = new TrialBuilder({
            trial_id: next_trial_id(),
            block_id: block.block_id,
            trial_index: trialIndex,
            condition
          });
          run_trial(trial, condition, {
            settings,
            stimBank,
            block_id: block.block_id,
            block_idx: blockIndex
          });
          compiledTrials.push(trial.build());
        });
      }

      const goodbyeInputs: Array<Resolvable<StimRef | StimSpec | null>> = [stimBank.get("good_bye")];
      if (settings.voice_enabled) {
        goodbyeInputs.push(stimBank.get("good_bye_voice"));
      }
      compiledTrials.push(
        buildWaitTrial(
          {
            trial_id: "goodbye",
            condition: "goodbye",
            trial_index: Number(settings.total_trials ?? 0)
          },
          null,
          "goodbye",
          goodbyeInputs, Number(settings.goodbye_min_wait)
        )
      );

      return compiledTrials;
    }
  });
}

export async function main(root: HTMLElement): Promise<void> {
  await run(root);
}

export default main;
