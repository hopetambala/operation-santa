import React from 'react';
import {Lightbulb} from 'lucide-react';

// The kit's React pieces (styles in brand/kit.css). Button, Field, Modal and PassphraseField live in ui.tsx and are re-skinned
// by the kit; these are the pieces the shell and the setup screens add.

// A toolbar item: an icon beside a short label, never the icon alone.
export function ToolbarItem({icon,label,onClick,disabled,title}:{icon:React.ReactNode;label:string;onClick:()=>void;disabled?:boolean;title?:string}){
  return <button type="button" className="toolbar-item" onClick={onClick} disabled={disabled} title={title}>{icon}<span>{label}</span></button>;
}
export function ToolbarGroup({children,label}:{children:React.ReactNode;label?:string}){
  return <div className="toolbar-group" role="group" aria-label={label}>{children}</div>;
}

export type SetupStep={title:string;detail:React.ReactNode};
// A step's first-time screen: what it is for in three numbered steps, a picture of where it ends up, and one button.
// Every step has one, shown until the step has its first piece of work (Hope, 2026-12-04: "every page should have an
// onboarding thing like routes").
export function Setup({id,title,lead,steps,actions,picture,tip,className='',...rest}:{
  id:string;title:string;lead?:React.ReactNode;steps:SetupStep[];actions:React.ReactNode;picture?:React.ReactNode;tip?:React.ReactNode;className?:string;
}&Omit<React.HTMLAttributes<HTMLElement>,'title'|'id'>){
  return <section className={`setup ${className}`.trim()} aria-labelledby={id} {...rest}>
    <div>
      <h2 id={id}>{title}</h2>
      {lead&&<p>{lead}</p>}
      <ol>{steps.map((step,i)=><li key={step.title}><b aria-hidden="true">{i+1}</b><span><strong>{step.title}</strong><span>{step.detail}</span></span></li>)}</ol>
      <div className="setup-actions">{actions}</div>
    </div>
    {(picture||tip)&&<div className="setup-picture">{picture}{tip&&<p className="setup-tip"><Lightbulb aria-hidden="true"/><span>{tip}</span></p>}</div>}
  </section>;
}

// The pages a route's packet prints, in order (printing.ts routeInto), drawn as small sheets of paper.
export function PacketPages(){
  return <div className="packet-pages" role="img" aria-label="A route's packet: cover map, route sheet, packing list, a letter page per family, bag labels">
    {['Cover map','Route sheet','Packing list','Letters','Bag labels'].map(name=><span key={name}><i/>{name}</span>)}
  </div>;
}
