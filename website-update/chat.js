// THE CHAT ASSISTANT
// Paste your Python chatbot's web address between the quotes, for example "https://clinic-chatbot.onrender.com".
// While it is empty, the chat still works with the simple answers in clinic.json.
const API_URL = "";

(() => {
  const root = document.createElement("div");
  root.className = "chat";
  root.innerHTML = `
    <section class="chat-panel" id="chat-panel" role="dialog" aria-labelledby="chat-title" hidden>
      <div class="chat-head"><h2 id="chat-title">Ask the clinic</h2><button type="button" class="chat-close">Close</button></div>
      <div class="chat-log" role="log" aria-live="polite" tabindex="0" aria-label="Conversation"></div>
      <div class="chat-chips"><button type="button">What are your timings?</button><button type="button">Do you see children?</button><button type="button">How do I book?</button></div>
      <form class="chat-form"><label class="sr" for="chat-input">Your question</label><input id="chat-input" maxlength="400" autocomplete="off" placeholder="Type a question"><button class="button" type="submit">Send</button></form>
      <p class="chat-note">Demo chatbot. It can make mistakes and can't give medical advice. Please don't share personal or health details.</p>
    </section>
    <button type="button" class="button chat-open" aria-expanded="false" aria-controls="chat-panel">Ask us</button>`;
  document.body.append(root);
  const $ = selector => root.querySelector(selector);
  const panel = $(".chat-panel"), log = $(".chat-log"), input = $("#chat-input"), opener = $(".chat-open"), send = $(".chat-form .button");
  const history = [];
  let clinic, busy = false;

  function say(role, text) {
    const line = document.createElement("p");
    line.className = "chat-" + role;
    line.textContent = text; // Plain text only, so a message can never run as code.
    log.append(line);
    log.scrollTop = log.scrollHeight;
    return line;
  }
  function toggle(open) {
    panel.hidden = !open;
    opener.hidden = open;
    opener.setAttribute("aria-expanded", open);
    if (!open) return opener.focus();
    if (!log.children.length) say("bot", "Hello! Ask me about timings, services, doctors or booking.");
    if (API_URL) fetch(API_URL).catch(() => {}); // Wakes a sleeping free server early.
    input.focus();
  }

  // Simple answers, using the same rules as the Python version
  const clean = text => text.toLowerCase().replaceAll("’", "'");
  const hasKeyword = (text, words) => words.some(word =>
    new RegExp(`(?<!\\w)${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:s|es)?(?!\\w)`).test(text));
  async function loadClinic() { return clinic ??= await (await fetch("clinic.json")).json(); }
  async function simpleReply(message) {
    const data = await loadClinic(), text = clean(message);
    for (const topic of [data.crisis, data.urgent, data.medical, ...data.answers]) if (hasKeyword(text, topic.keywords)) return topic.reply;
    return data.fallback;
  }
  async function getReply(message, waiting) {
    // Emergencies are answered here at once, without waiting for any server.
    const data = await loadClinic(), text = clean(message);
    for (const topic of [data.crisis, data.urgent]) if (hasKeyword(text, topic.keywords)) return topic.reply;
    if (!API_URL) return simpleReply(message);
    const slow = setTimeout(() => waiting.textContent = "Waking up the assistant. This can take a minute.", 5000);
    try {
      const response = await fetch(API_URL.replace(/\/$/, "") + "/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history: history.slice(-8) }), signal: AbortSignal.timeout(80000)
      });
      const answer = await response.json();
      return answer.reply || answer.error || simpleReply(message);
    } catch { return simpleReply(message); }
    finally { clearTimeout(slow); }
  }
  async function ask(message) {
    message = message.trim();
    if (!message || busy) return;
    busy = send.disabled = true;
    $(".chat-chips").hidden = true;
    say("user", message);
    input.value = "";
    const waiting = say("bot", "Typing...");
    let reply;
    try { reply = await getReply(message, waiting); }
    catch { reply = "Sorry, I can't answer right now. If this is an emergency in India, call 112."; }
    waiting.remove();
    say("bot", reply);
    history.push({ role: "user", text: message }, { role: "bot", text: reply });
    busy = send.disabled = false;
    input.focus();
  }

  opener.addEventListener("click", () => toggle(true));
  $(".chat-close").addEventListener("click", () => toggle(false));
  panel.addEventListener("keydown", event => { if (event.key === "Escape") toggle(false); });
  $(".chat-form").addEventListener("submit", event => { event.preventDefault(); ask(input.value); });
  $(".chat-chips").addEventListener("click", event => { if (event.target.matches("button")) ask(event.target.textContent); });
})();
