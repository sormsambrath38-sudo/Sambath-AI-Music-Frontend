/**
 * Preview-first integration adapter.
 *
 * Contract: load this only on a unified document that contains the complete
 * production DOM/runtime and the Preview presentation shell. Production owns
 * all state, API calls, history, credits, jobs and playback. Preview owns only
 * presentation and navigation. Never create a second chat state.
 */
(function previewProductionBridge(){
  "use strict";

  const required = [
    "assistant", "assistantChatMessages", "assistantChatInput",
    "assistantChatSend", "assistantClearChat", "assistantUseAsLyrics",
    "assistantUseAsDescription", "create", "songs", "community",
    "assistantView", "messages", "chatInput", "sendChat", "newChat",
    "sendToCreate"
  ];

  const byId = id => document.getElementById(id);
  const missing = ids => ids.filter(id => !byId(id));

  function status(message, state="info"){
    const node=byId("previewIntegrationStatus");
    if(!node)return;
    node.textContent=message;
    node.dataset.state=state;
    node.hidden=false;
  }

  function moveNode(node, target, before=null){
    if(!node || !target) return false;
    target.insertBefore(node,before);
    return true;
  }

  function init(){
    const absent=missing(required);
    if(absent.length){
      status("Unified app integration is blocked. Missing: "+absent.join(", "),"blocked");
      console.error("[SAMBATH Preview Bridge] Missing required nodes:",absent);
      return;
    }

    const previewMessages=byId("messages");
    const previewInput=byId("chatInput");
    const previewSend=byId("sendChat");
    const previewNew=byId("newChat");
    const previewUse=byId("sendToCreate");
    const prodMessages=byId("assistantChatMessages");
    const prodInput=byId("assistantChatInput");
    const prodSend=byId("assistantChatSend");
    const prodClear=byId("assistantClearChat");

    // Move the canonical production message list into the visible Preview
    // message viewport. No copied messages and no duplicate history state.
    previewMessages.replaceChildren();
    moveNode(prodMessages,previewMessages);

    // Replace the Preview-only composer with production's canonical controls.
    // Existing inline production onclick handlers remain attached to their
    // original elements after moving them.
    const composer=previewInput.parentElement;
    const productionComposer=document.createElement("div");
    productionComposer.className="chat-compose preview-production-composer";
    moveNode(prodInput,productionComposer);
    moveNode(prodSend,productionComposer);
    composer.replaceWith(productionComposer);

    // Keep production Clear Chat as the only new-chat action.
    previewNew.addEventListener("click",()=>prodClear.click());
    previewUse.addEventListener("click",()=>{
      const useLyrics=byId("assistantUseAsLyrics");
      const useDescription=byId("assistantUseAsDescription");
      if(useLyrics && !useLyrics.disabled) useLyrics.click();
      else if(useDescription && !useDescription.disabled) useDescription.click();
      else status("សូមឱ្យ AI បង្កើត Lyrics ឬ Song Description ជាមុនសិន។","info");
    });

    // Production sections remain in the document because their scripts depend
    // on their controls. The Preview nav switches the canonical app sections.
    const destinations={
      homeView:"home",
      assistantView:"assistant",
      createView:"create",
      libraryView:"songs",
      communityView:"community"
    };
    document.querySelectorAll("[data-view]").forEach(button=>{
      const destination=destinations[button.dataset.view] || button.dataset.view;
      if(!byId(destination))return;
      button.addEventListener("click",()=>{
        const trigger=document.querySelector('#appBottomNavigation [data-view="'+destination+'"]');
        if(trigger && trigger!==button) trigger.click();
      });
    });
    document.querySelectorAll("[data-open]").forEach(button=>{
      const destination=destinations[button.dataset.open] || button.dataset.open;
      button.addEventListener("click",()=>{
        const trigger=document.querySelector('#appBottomNavigation [data-view="'+destination+'"]');
        if(trigger)trigger.click();
      });
    });

    // Never let Preview's fake Generate handler or demo response coexist with
    // production handlers. A Preview generate button is deliberately disabled
    // until the Create Studio controls are migrated to canonical production IDs.
    const demoGenerate=byId("generate");
    if(demoGenerate){
      demoGenerate.disabled=true;
      demoGenerate.title="Create Studio integration is not enabled yet.";
    }

    status("AI Assistant controls now use the production conversation and API handlers. Provider availability is separate.","ready");
  }

  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});
  else init();
})();
