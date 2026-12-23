// Step 8 · Connects the page to the agent with the official AG-UI client.
//
//   agent.runAgent(...)  POSTs a RunAgentInput to /agent and reads the SSE stream
//   subscriber           reacts to events: messages, tool calls, shared state
//   FRONTEND_TOOLS       tools that run here, in the browser (human in the loop)
//
// Docs: https://docs.ag-ui.com

import { HttpAgent } from "@ag-ui/client";
import { $ } from "./dom.js";
import * as view from "./view.js";

// One agent object per conversation: a new threadId starts a fresh session on the server.
const newConversation = () => new HttpAgent({ url: "/agent", threadId: crypto.randomUUID() });
let agent = newConversation();

// The agent can call this tool, but it runs in the browser: we ask the customer.
const FRONTEND_TOOLS = [{
  name: "confirm_payment",
  description: "Ask the customer to confirm the payment. Returns {approved, total}.",
  parameters: {
    type: "object",
    properties: {
      summary: { type: "string", description: "One line: movie, show time and seats" },
      total: { type: "number", description: "Amount to pay in rupees" },
    },
    required: ["summary", "total"],
  },
}];

let pendingConfirm = null; // { toolCallId, summary, total } while the agent waits for the customer

const subscriber = {
  onEvent: ({ event }) => view.logEvent(event),
  onMessagesChanged: ({ messages }) => view.renderMessages(messages),
  onStateChanged: ({ state }) => view.renderState(state, onA2UIAction),
  onToolCallStartEvent: ({ event }) => {
    if (event.toolCallName !== "confirm_payment") view.showActivity(event.toolCallName); // e.g. "🔎 Finding showtimes…"
  },
  onToolCallEndEvent: ({ event, toolCallName, toolCallArgs }) => {
    if (toolCallName === "confirm_payment") pendingConfirm = { toolCallId: event.toolCallId, ...toolCallArgs };
  },
  onRunErrorEvent: ({ event }) => view.showError(event.message), // the agent reported an error
  onRunFailed: ({ error }) => view.showError(error.message),     // the connection itself failed
};

async function run() {
  view.setBusy(true);
  try {
    await agent.runAgent({ tools: FRONTEND_TOOLS }, subscriber);
  } catch (error) {
    view.showError(error.message);
  } finally {
    view.setBusy(false);
    view.clearActivity();
    if (pendingConfirm) view.showConfirm(pendingConfirm);
  }
}

/** Send a message as the customer. Also used by the home page's Book buttons. */
export function ask(content) {
  view.clearError();
  agent.addMessage({ id: crypto.randomUUID(), role: "user", content });
  run();
}

/** Clear chat: forget the messages and shared state, and start a new thread. (Not while a run is going.) */
export function clearChat() {
  if (document.body.classList.contains("busy")) return;
  agent = newConversation();
  pendingConfirm = null;
  view.reset();
}

// A click inside an A2UI surface: send the spec-shaped action message to the agent.
function onA2UIAction(actionMessage) {
  ask(`A2UI action: ${JSON.stringify(actionMessage)}`);
}

// The customer's answer becomes the result of the confirm_payment tool call.
function answerConfirm(approved) {
  const { toolCallId, total } = pendingConfirm;
  pendingConfirm = null;
  view.hideConfirm();
  agent.addMessage({ id: crypto.randomUUID(), role: "tool", toolCallId, content: JSON.stringify({ approved, total }) });
  run();
}

$("composer").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = $("prompt");
  const text = input.value.trim();
  if (text) {
    input.value = "";
    ask(text);
  }
});
$("confirm-yes").addEventListener("click", () => answerConfirm(true));
$("confirm-no").addEventListener("click", () => answerConfirm(false));
