"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const html=fs.readFileSync("index.html","utf8");

test("assistant frontend loads and creates authenticated persistent conversations",()=>{
 assert.ok(html.includes('assistantHistoryRequest("/api/v1/assistant/conversations?limit=1")'));
 assert.ok(html.includes('method:"POST",body:JSON.stringify({title:"New conversation"})'));
 assert.ok(html.includes('Authorization:"Bearer "+session.access_token'));
});

test("assistant frontend sends conversation ID and restores saved messages",()=>{
 assert.ok(html.includes('conversation_id:extra.conversation_id ?? (action==="companion_chat"?assistantConversationId:null)'));
 assert.ok(html.includes('assistantConversationHistory=(history.messages||[]).slice(-12)'));
 assert.ok(html.includes('assistantHistoryRequest("/api/v1/assistant/conversations/"+encodeURIComponent(assistantConversationId)+"/messages?limit=100")'));
});

test("starting a new assistant chat archives the previous conversation",()=>{
 assert.ok(html.includes('method:"DELETE"'));
 assert.ok(html.includes("async function startNewAssistantConversation()"));
 assert.ok(html.includes("function clearAssistantChat(){\n return startNewAssistantConversation();"));
});

test("assistant UI explains account-backed history and keeps generation credits separate",()=>{
 assert.ok(html.includes("Conversation history is saved to your account"));
 assert.ok(html.includes("music generation uses separate SAMBATH Credits"));
});
