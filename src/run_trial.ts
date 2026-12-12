import {
  set_trial_context,
  type StimBank,
  type TaskSettings,
  type TrialBuilder
} from "psyflow-web";

export function run_trial(
  trial: TrialBuilder,
  condition: string,
  context: {
    settings: TaskSettings;
    stimBank: StimBank;
    block_id: string;
    block_idx: number;
  }
): TrialBuilder {
  const { settings, stimBank, block_id, block_idx } = context;
  const condition_id = String(condition);
  const instructionDuration = Number(settings.instruction_duration);
  const rest_duration = Number(settings[`${condition_id}_duration`] ?? 0);
  const trigger_map = (settings.triggers ?? {}) as Record<string, unknown>;

  const fields = {
    condition_id, block_idx, phase: "fixation", subject_id: settings.subject_id,
    run_mode: settings.preview_mode === "demo" ? "demo" : "human",
    rest_duration_s: rest_duration, rest_offset_trigger: trigger_map[`${condition_id}_offset`]
  };
  Object.entries(fields).forEach(([key,value]) => trial.setTrialState(key,value));
  const instructionUnit = trial.unit("instruction").addStim(stimBank.get(`${condition_id}_instruction`));
  if (settings.voice_enabled) {
    instructionUnit.addStim(stimBank.get(`${condition_id}_instruction_voice`));
  }
  set_trial_context(instructionUnit, {
    trial_id: trial.trial_id,
    phase: "block_instruction",
    deadline_s: instructionDuration,
    valid_keys: settings.key_list,
    block_id,
    condition_id,
    task_factors: {
      condition: condition_id,
      stage: "block_instruction",
      block_idx
    },
    stim_id: `${condition_id}_instruction`
  });
  instructionUnit.captureResponse({
    keys: settings.key_list, duration: instructionDuration, terminate_on_response: false
  }).to_dict();
  trial.finalize((snapshot, _runtime, helpers) => {
    helpers.setTrialState("instruction_incidental_space", Boolean(snapshot.units.instruction?.response));
  });

  const restUnit = trial.unit("rest").addStim(stimBank.get(`${condition_id}_stim`));
  set_trial_context(restUnit, {
    trial_id: trial.trial_id,
    phase: "fixation",
    deadline_s: rest_duration,
    valid_keys: [],
    block_id,
    condition_id,
    task_factors: {
      condition: condition_id,
      stage: "rest_window",
      block_idx
    },
    stim_id: `${condition_id}_stim`
  });
  restUnit
    .show({ duration: rest_duration, onset_trigger: Number(trigger_map[`${condition_id}_onset`]) })
    .to_dict();

  return trial;
}
