import React from 'react';
import {Check,Upload,Route,Mail} from 'lucide-react';
import {workspaceSteps,stepForPage} from '../workspace';

type StepLabel = typeof workspaceSteps[number]['label'];
const ICONS:Record<StepLabel,typeof Upload>={Import:Upload,Routes:Route,'Mail merge':Mail};

// The three steps are the sidebar (kit.css): each shows what's left, and a check mark once it had work and none is left
// (onboarding.ts stepsDone). The icon says which step it is; its number stays in the name for screen readers.
export function StepBar({page,work,done,navigate,target,hints}:{
  page:string;
  work:Record<StepLabel,string>;
  // Where each step opens, when not its first page (workspace.ts stepTarget).
  target?:(label:StepLabel)=>string;
  done?:Record<StepLabel,boolean>;
  navigate:(page:string)=>void;
  // What's left in each step, spelled out (onboarding.ts stepHints): shown as the button's tooltip.
  hints?:Partial<Record<StepLabel,string>>;
}) {
  const current=stepForPage(page);
  return <nav className="nav-pills step-bar" aria-label="Season workflow">
    {workspaceSteps.map((step,index)=>{
      const Icon=ICONS[step.label];const isDone=!!done?.[step.label];
      return <button type="button" key={step.label} className={[current===step?'active':'',isDone?'done':''].filter(Boolean).join(' ')}
        aria-current={current===step?'step':undefined} title={hints?.[step.label]||undefined} onClick={()=>navigate(target?target(step.label):step.pages[0])}>
        <span className="step-number" role="img" aria-label={isDone?`Step ${index+1}, done`:`Step ${index+1}`}>{isDone?<Check size={14} strokeWidth={2.5} aria-hidden="true"/>:<Icon size={17} aria-hidden="true"/>}</span>
        <span><strong>{step.label}</strong><small>{work[step.label]}</small></span>
      </button>;
    })}
  </nav>;
}
