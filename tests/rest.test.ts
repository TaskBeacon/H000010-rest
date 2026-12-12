import { it, expect } from "vitest";
import { parsePsyflowConfig, StimBank, TaskSettings, TrialBuilder } from "psyflow-web";
import config from "../config/config.yaml?raw";
import { run_trial } from "../src/run_trial";
import { generate_rest_conditions } from "../src/utils";

it("alternates the four passive windows", () => {
  expect(generate_rest_conditions(4)).toEqual(["EC","EO","EC","EO"]);
});

it("retains both markers without scoring rest as a keyboard miss", () => {
  const parsed = parsePsyflowConfig(config);
  const settings = TaskSettings.from_dict(parsed.task_config);
  settings.triggers = parsed.trigger_config;
  const stimBank = new StimBank(parsed.stim_config);
  for (const condition of ["EC","EO"]) {
    const trial = new TrialBuilder({trial_id:1,trial_index:0,condition,block_id:"block_0"});
    const compiled = run_trial(trial,condition,{settings,stimBank,block_id:"block_0",block_idx:0}).build();
    const onset = condition==="EC" ? 10 : 20;
    expect(compiled.units[0]).toMatchObject({op:"capture_response",duration:12,
      response_cfg:{keys:["space"], terminate_on_response:false, timeout_trigger:null, response_trigger:null}});
    expect(compiled.units[1]).toMatchObject({op:"show",duration:180,onset_trigger:onset});
    expect(compiled.trial_state.rest_offset_trigger).toBe(onset+1);
  }
});
