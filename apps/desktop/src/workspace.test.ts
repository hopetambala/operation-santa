import {describe,expect,it} from 'vitest';
import {workspaceSteps,stepForPage} from './workspace';

describe('three-step workspace',()=>{
  it('opens the three steps in coordinator order; Mail merge opens on the merge, not letter review (Hope, 2026-12-03)',()=>{
    expect(workspaceSteps.map(step=>[step.label,...step.pages])).toEqual([
      ['Import','Families','Address review'],['Routes','Route planner','Assignment map','Teams'],['Mail merge','Letter pages','Letter review','Toy sorting','Production Run']
    ]);
  });
  it('identifies a step from its secondary page and keeps season tools separate',()=>{
    expect(stepForPage('Address review')?.label).toBe('Import');
    expect(stepForPage('Teams')?.label).toBe('Routes');
    expect(stepForPage('Letter review')?.label).toBe('Mail merge');
    expect(stepForPage('Settings')).toBeUndefined();
  });
});
