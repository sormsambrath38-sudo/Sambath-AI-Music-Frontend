/**
 * Preview-first UI bridge for the production SAMBATH AI MUSIC runtime.
 *
 * This file is intentionally an adapter only. It must be loaded after the
 * production runtime (Supabase, assistant handlers, navigation and player).
 * It does not implement fake AI, generation, credit or community behavior.
 */
(function previewProductionBridge(){
  "use strict";

  const required = [
    "assistantChatMessages",
    "assistantChatInput",
    "assistantChatSend",
    "assistantClearChat",
    "lyrics",
    "songDescription",
    "title",
    "style",
    "vocal",
    "mood",
    "tempo"
  ];

  function byId(id){ return document.getElementById(id); }
  function missing(ids){ return ids.filter(id => !byId(id)); }

  function setStatus(message, kind){
    const node = byId("previewIntegrationStatus");
    if(!node) return;
    node.textContent = message;
    node.dataset.state = kind || "info";
    node.hidden = false;
  }

  function openProductionView(id){
    const target = byId(id);
    if(!target) return false;
    const trigger = document.querySelector('[data-view="'+id+'"]');
    if(trigger){ trigger.click(); return true; }
    document.querySelectorAll(".view").forEach(view => {
      view.classList.toggle("active", view === target);
    });
    window.scrollTo({top:0,behavior:"smooth"});
    return true;
  }

  function bindClick(previewId, callback){
    const node = byId(previewId);
    if(!node) return false;
    node.addEventListener("click", callback);
    return true;
  }

  function init(){
    const absent = missing(required);
    if(absent.length){
      setStatus("App integration is incomplete: "+absent.join(", "), "blocked");
      console.error("[SAMBATH Preview Bridge] Missing production elements:", absent);
      return;
    }

    const send = byId("sendChat");
    const input = byId("chatInput");
    const messages = byId("messages");
    if(!send || !input || !messages){
      setStatus("AI Chat UI mapping is incomplete. No demo response will be shown.", "blocked");
      return;
    }

    // Use the production assistant composer and send handler as the single
    // source of truth. The preview composer is only a visual entry point.
    const productionInput = byId("assistantChatInput");
    const productionSend = byId("assistantChatSend");
    if(productionInput && productionSend){
      const submit = () => {
        const value = input.value.trim();
        if(!value || productionSend.disabled) return;
        productionInput.value = value;
        input.value = "";
        productionSend.click();
      };
      send.addEventListener("click", submit);
      input.addEventListener("keydown", event => {
        if(event.key === "Enter" && !event.shiftKey){
          event.preventDefault();
          submit();
        }
      });
    }

    bindClick("newChat", () => byId("assistantClearChat")?.click());
    bindClick("sendToCreate", () => {
      const source = byId("assistantUseAsDescription");
      if(source && !source.disabled) source.click();
      else openProductionView("create");
    });

    // Preview view buttons navigate to production-owned sections; no duplicate
    // feature state or demo data is created.
    document.querySelectorAll("[data-preview-destination]").forEach(button => {
      button.addEventListener("click", () => {
        const id = button.dataset.previewDestination;
        if(id) openProductionView(id);
      });
    });

    setStatus("Preview UI is connected to production handlers. AI responses and generation depend on backend availability.", "ready");
  }

  if(document.readyState === "loading"){
    document.addEventListener("DOMContentLoaded", init, {once:true});
  }else{
    init();
  }
})();
