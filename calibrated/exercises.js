// Calibrated: the rules of the two exercises.
// Data tables and pure functions only. No DOM, no storage, no network.
// Browser: window.Calibrated. Node: require("./exercises.js").
(function (root) {
  "use strict";

  const fill = (text, values) =>
    text.replace(/\{(\w+)\}/g, (match, key) => (key in values ? String(values[key]) : match));

  // Ends a string with a full stop unless it already has end punctuation.
  const sentence = text => (/[.?!]$/.test(text) ? text : text + ".");

  const joinAnd = items =>
    items.length < 2 ? items.join("") : items.slice(0, -1).join(", ") + " and " + items[items.length - 1];

  /* ------------------------------------------------------------------
     Exercise 1: Fix this outreach email
     ------------------------------------------------------------------ */

  const outreachStrings = {
    title: "Fix this outreach email",
    intro: "Six things in this first email are linked to fewer replies in Juicebox’s 2026 report. Click the parts you would change.",
    fiction: "Quillfield, Avery and Morgan are made up.",
    progress: "Fixes: {n} of 6",
    words: "Body: {w} words",
    hint: "Show me one",
    fixAll: "Fix all six",
    reset: "Start over",
    findingsTitle: "What the report found",
    findingsEmpty: "Each fix you make shows its finding here.",
    limits: "“These are observed patterns, not randomized experiments: teams choose their own tactics, and some of what we see may reflect campaign quality.”",
    limitsSource: "Proven practices from 10M candidate emails, Juicebox, 2026. Each figure is a relative change in its own metric, measured within the same team.",
    noAdd: "The figures are separate findings. They are not added together, and this page does not predict a reply rate.",
    endTitle: "Six fixes. 132 words down to 48.",
    endFoundAll: "You found all six.",
    endFoundSome: "You found {found} of 6. The other {shown} were shown to you.",
    endFoundNone: "All six were shown to you. Start over to try finding them yourself.",
    endWhat: "The email now names the role, says why it fits this person, and ends with a question. The job description and the calendar link wait until Avery replies.",
    endNext: "Next: 301 Agents",
    emailLabel: "Draft email. 12 parts. Activate a part you would change."
  };

  // after: text once the fix is made. null means the part is removed.
  const segments = [
    { id: "S1", part: "Subject, words", text: "Quick question, Avery", fix: "F1", after: "Account Executive at Quillfield, Austin" },
    { id: "S2", part: "Subject, emoji", text: "👋", fix: "F2", after: null },
    { id: "B1", part: "Greeting", text: "Hi Avery,", keep: "Keep this. None of the six findings is about the greeting." },
    { id: "B2", part: "Opener", text: "I hope your week is going well! I’m a recruiter at Quillfield, and I came across your profile while looking for sales talent.", fix: "F5", after: null },
    { id: "B3", part: "Company story", text: "Quillfield was founded on the belief that hospital scheduling should be simple. We are a passionate, fast-moving team with a strong culture and big plans for next year. We care deeply about our mission, and we are looking for great people to grow with us.", fix: "F5", after: null },
    { id: "B4", part: "Fit", text: "Your work selling scheduling software to hospital systems is close to what this role needs.", keep: "Keep this. It explains why the role fits this person. In the report, first emails that do this get 16% more interested replies." },
    { id: "B5", part: "Role", text: "We have an Account Executive opening in Austin, and you would own our hospital accounts across Central Texas.", keep: "Keep this. It says what the role is and what the person would own." },
    { id: "B5e", part: "Emoji after the sentence", text: "🙌", fix: "F2", after: null },
    { id: "B6", part: "Job link", text: "You can read the full job description here: quillfield.example/jobs/ae-austin", link: "quillfield.example/jobs/ae-austin", fix: "F3", after: null },
    { id: "B7", part: "Calendar link", text: "If it sounds interesting, grab any time on my calendar: quillfield.example/meet/morgan", link: "quillfield.example/meet/morgan", fix: "F4", after: null },
    { id: "B8", part: "Closing", text: "Looking forward to hearing from you.", fix: "F6", after: "Would you be open to a short call next week?" },
    { id: "B9", part: "Signature", text: "Morgan\nRecruiter, Quillfield", keep: "Keep this. Juicebox’s help page recommends a signature, and the report does not address it." }
  ];

  // Paragraphs of the email body, by segment.
  const bodyLayout = [["B1"], ["B2"], ["B3"], ["B4", "B5", "B5e"], ["B6"], ["B7"], ["B8"], ["B9"]];

  const REPLIES = "Replies";
  const INTERESTED = "Interested replies";
  const fixes = {
    F1: { label: "Name the role in the subject", findings: [{ text: "+14% replies when the subject line names the role.", metric: REPLIES }] },
    F2: { label: "Remove the emoji", findings: [
      { text: "Emoji in the subject line: 10% fewer replies.", metric: REPLIES },
      { text: "Emoji in the body of a first email: 18% fewer interested replies.", metric: INTERESTED }] },
    F3: { label: "Leave out the job description link", findings: [{ text: "A link to the job description costs 17% of interested replies. It can wait until they reply.", metric: INTERESTED }] },
    F4: { label: "Leave out the calendar link", findings: [{ text: "First emails with a scheduling link get 26% fewer interested replies. Send the link after they reply.", metric: INTERESTED }] },
    F5: { label: "Get it under 100 words", findings: [{ text: "First emails under 100 words: +9% interested replies.", metric: INTERESTED }] },
    F6: { label: "End with a direct question", findings: [{ text: "Ending with a direct question: +8% interested replies.", metric: INTERESTED }] }
  };
  const fixOrder = ["F1", "F2", "F3", "F4", "F5", "F6"];
  const hintOrder = ["S1", "S2", "B2", "B6", "B7", "B8"];

  const segmentById = id => segments.find(segment => segment.id === id);

  // made: [{ fix, how: "found" | "shown" }] in the order the fixes were made.
  const outreachStart = () => ({ made: [], outlined: [] });
  const isFixed = (state, fix) => state.made.some(entry => entry.fix === fix);

  // Current text of a segment, or null when it has been removed.
  function segmentText(state, id) {
    const segment = segmentById(id);
    return segment.fix && isFixed(state, segment.fix) ? segment.after : segment.text;
  }

  function segmentStatus(state, id) {
    const segment = segmentById(id);
    if (!segment.fix || !isFixed(state, segment.fix)) return "open";
    return segment.after === null ? "removed" : "fixed";
  }

  function makeFix(state, fix, how) {
    if (isFixed(state, fix)) return state;
    const shown = how === "shown" || state.outlined.some(id => segmentById(id).fix === fix);
    return { made: [...state.made, { fix, how: shown ? "shown" : "found" }], outlined: state.outlined };
  }

  // What a click does: { kind: "fix" | "keep" | "none", state, fix?, message? }
  function clickSegment(state, id) {
    const segment = segmentById(id);
    if (!segment.fix) return { kind: "keep", state, message: segment.keep };
    if (isFixed(state, segment.fix)) return { kind: "none", state };
    return { kind: "fix", state: makeFix(state, segment.fix, "found"), fix: segment.fix };
  }

  // "Show me one": outlines the first unfixed part in reading order.
  function showOne(state) {
    const id = hintOrder.find(candidate => !isFixed(state, segmentById(candidate).fix));
    if (!id) return { state, segment: null };
    const outlined = state.outlined.includes(id) ? state.outlined : [...state.outlined, id];
    return { state: { made: state.made, outlined }, segment: id };
  }

  const remainingFixes = state => fixOrder.filter(fix => !isFixed(state, fix));

  const countWords = text => text.split(/\s+/).filter(token => /[\p{L}\p{N}]/u.test(token)).length;

  const bodyWords = state =>
    bodyLayout.flat().reduce((sum, id) => sum + countWords(segmentText(state, id) || ""), 0);

  const subjectText = state =>
    [segmentText(state, "S1"), segmentText(state, "S2")].filter(Boolean).join(" ");

  function emailText(state) {
    const paragraphs = bodyLayout
      .map(ids => ids.map(id => segmentText(state, id)).filter(Boolean).join(" "))
      .filter(Boolean);
    return ["Subject: " + subjectText(state), ...paragraphs].join("\n\n");
  }

  function outreachResult(state) {
    const found = state.made.filter(entry => entry.how === "found").length;
    const shown = state.made.length - found;
    const done = state.made.length === fixOrder.length;
    const line = !done ? null
      : shown === 0 ? outreachStrings.endFoundAll
      : found === 0 ? outreachStrings.endFoundNone
      : fill(outreachStrings.endFoundSome, { found, shown });
    return { done, found, shown, line };
  }

  function segmentLabel(state, id) {
    const { part } = segmentById(id);
    const text = segmentText(state, id);
    const status = segmentStatus(state, id);
    if (status === "removed") return part + ", removed.";
    const name = id === "S1" ? "Subject line" : part;
    if (status === "fixed") return name + ", fixed: " + sentence(text);
    if (id === "S2") return "Waving hand emoji in the subject line. Change this?";
    if (id === "B5e") return "Raised hands emoji after the sentence. Change this?";
    return name + ": " + sentence(text.replace("\n", ", ")) + " Change this?";
  }

  const fixAnnouncement = (state, fix) =>
    "Fixed: " + fixes[fix].label + ". " + fixes[fix].findings.map(finding => finding.text).join(" ") +
    " " + state.made.length + " of 6 fixes made. Body is now " + bodyWords(state) + " words.";

  /* ------------------------------------------------------------------
     Exercise 2: You calibrate it
     ------------------------------------------------------------------ */

  const calibrateStrings = {
    title: "You calibrate it",
    label: "Illustration of the principle in Juicebox’s docs. Not a simulation of the Agent.",
    roleTitle: "Fictional role: Account Executive, Austin",
    roleCompany: "Quillfield is a made-up 60-person startup that sells scheduling software to hospitals.",
    roleLead: "You would take a call with someone who:",
    rolePoints: ["Has sold to hospitals or health systems", "Has worked at a growth-stage startup", "Closes new business"],
    how: "Review three profiles. Approve the ones you would take a call with. Then pick one note for the Agent.",
    batch: "Batch {b}",
    toldTitle: "What the Agent has been told",
    approve: "Approve",
    reject: "Reject",
    changed: "Matches your note",
    noteTitle: "Pick one note for the Agent",
    noteHelp: "In Juicebox, feedback is optional and strongly encouraged.",
    skip: "Skip the note",
    skipLabel: "Skip the note. Send no feedback for this batch.",
    reset: "Start over",
    hint: "Hint: pick the note that names what is off, the way you would tell a new sourcer.",
    logTitle: "Your notes, batch by batch",
    next: "Next: the CircleCI story",
    endA: {
      title: "The Agent moves on to outreach setup.",
      body: "You named all three points in {b} batches.",
      shortest: "Three is the fewest this exercise allows.",
      next: "In Juicebox, this is where you choose your outreach, daily volume and approval type. Nothing runs until you select “Start sourcing”. That is a separate step.",
      rule: "In Juicebox, the Agent decides when calibration is done. This page stops after three specific notes. That is this page’s own rule, not Juicebox’s.",
      addon: "Agents are an optional add-on, and they don’t replace your judgment."
    },
    endB: {
      title: "Six batches in, the Agent is still calibrating.",
      body: "You named {k} of 3 points. Never named: {points}.",
      docs: "From Juicebox’s docs: “If you haven’t gotten to the settings questions yet, the agent isn’t done calibrating and will not run.”",
      tip: "Try again and pick the note that names what is off.",
      rule: "In Juicebox, the Agent decides when calibration is done. This page stops after six batches. That is this page’s own rule, not Juicebox’s."
    },
    decisions: {
      good: "Your decisions: all {n} were in line with the brief.",
      mixed: "Your decisions: {m} of {n} were in line with the brief.",
      approved: "Your decisions: you approved all {n}. {x} of them were off on one point. Approving with a “yes, but” note is a real option in Juicebox.",
      rejected: "Your decisions: you rejected all {n}. {y} of them matched the brief on all three points."
    }
  };

  const points = [
    { key: "customer", slot: "A", label: "Sells to", target: "Hospitals and health systems", phrase: "who they sell to",
      reject: "Right role, wrong customer. We need people who have sold to hospitals or health systems, not {off}.",
      yesBut: "Good closer, but I’d prefer someone who has sold to hospitals or health systems." },
    { key: "stage", slot: "B", label: "Company stage", target: "Growth-stage startup", phrase: "company stage",
      reject: "Right skills, wrong company stage. We need growth-stage startup experience, not a {off}.",
      yesBut: "Strong background, but I’d prefer someone who has sold at a growth-stage startup." },
    { key: "scope", slot: "C", label: "Scope", target: "Closes new business", phrase: "scope",
      reject: "Wrong scope. We need someone who closes new business, not someone who {off}.",
      yesBut: "Knows the customer, but I’d prefer someone who closes new business." }
  ];
  const pointByKey = key => points.find(point => point.key === key);
  const pointBySlot = slot => points.find(point => point.slot === slot);

  const AE = "Account Executive", EAE = "Enterprise Account Executive", AM = "Account Manager", SE = "Sales Engineer";
  // batches[b - 1]: slot -> [initials, title when off, off value, {off} in notes]
  const batches = [
    { order: "ABC", A: ["A.K.", AE, "Retail chains", "retail chains"], B: ["R.M.", EAE, "Large public company", "large public company"], C: ["J.T.", AM, "Manages renewals", "manages renewals"] },
    { order: "BCA", A: ["D.S.", AE, "Hotel groups", "hotel groups"], B: ["L.P.", EAE, "Global enterprise", "global enterprise"], C: ["N.W.", AM, "Manages existing accounts", "manages existing accounts"] },
    { order: "CAB", A: ["C.B.", AE, "School districts", "school districts"], B: ["E.H.", EAE, "Large public company", "large public company"], C: ["M.V.", SE, "Runs demos, does not close", "runs demos"] },
    { order: "ACB", A: ["T.G.", AE, "Law firms", "law firms"], B: ["S.O.", EAE, "Global enterprise", "global enterprise"], C: ["P.F.", AM, "Manages renewals", "manages renewals"] },
    { order: "BAC", A: ["H.Y.", AE, "Car dealerships", "car dealerships"], B: ["B.C.", EAE, "Large public company", "large public company"], C: ["K.D.", AM, "Manages existing accounts", "manages existing accounts"] },
    { order: "CBA", A: ["F.A.", AE, "Restaurant groups", "restaurant groups"], B: ["G.R.", EAE, "Global enterprise", "global enterprise"], C: ["W.L.", SE, "Runs demos, does not close", "runs demos"] }
  ];
  const LAST_BATCH = batches.length;

  // told: the set L, kept in the fixed order customer, stage, scope.
  const calibrateStart = () => ({ batch: 1, told: [], decisions: {}, log: [], strip: null, end: null });

  function profileFor(batch, slot, told, changedKey) {
    const [initials, offTitle, offValue, offPhrase] = batches[batch - 1][slot];
    const point = pointBySlot(slot);
    const fits = told.includes(point.key);
    return {
      slot, initials, fits, point: point.key, offPhrase,
      title: fits ? AE : offTitle,
      rows: points.map(({ key, label, target }) => ({
        key, label,
        value: key === point.key && !fits ? offValue : target,
        changed: key === changedKey
      }))
    };
  }

  // The three cards of the current batch, in screen order.
  function profiles(state) {
    const changed = state.strip ? state.strip.changed : null;
    return [...batches[state.batch - 1].order].map(slot => profileFor(state.batch, slot, state.told, changed));
  }

  function decide(state, slot, decision) {
    if (state.end) return state;
    return { ...state, decisions: { ...state.decisions, [slot]: decision } };
  }

  const allDecided = state => ["A", "B", "C"].every(slot => state.decisions[slot]);

  function rationale(profile, decision) {
    const { label } = pointByKey(profile.point);
    if (decision === "approve") {
      return profile.fits ? "Approved. Matches the brief on all three points."
        : "Approved. One point is off: " + label + ". A note can say so.";
    }
    return profile.fits ? "Rejected, though it matches the brief on all three points."
      : "Rejected. Off on one point: " + label + ".";
  }

  const inLine = (profile, decision) => (decision === "approve") === profile.fits;

  // Note buttons in screen order.
  function noteOptions(state) {
    const rejected = Object.values(state.decisions).filter(decision => decision === "reject").length;
    const vague = { kind: "vague", text: rejected >= 2 ? "Not quite right." : "Looks fine." };
    const skip = { kind: "skip", text: calibrateStrings.skip };
    const [first, second] = points.filter(point => !state.told.includes(point.key)).slice(0, 2).map(point => ({
      kind: "specific",
      point: point.key,
      text: state.decisions[point.slot] === "reject"
        ? fill(point.reject, { off: batches[state.batch - 1][point.slot][3] })
        : point.yesBut
    }));
    const order = state.batch % 2 ? [vague, first, skip, second] : [first, skip, second, vague];
    return order.filter(Boolean);
  }

  function changeStrip(option, told, missesInRow) {
    if (option.kind === "specific") {
      const left = points.filter(point => !told.includes(point.key)).map(point => point.phrase);
      return {
        changed: option.point, heading: "You said why.", hint: null,
        body: "Every profile in this batch is on target for " + pointByKey(option.point).phrase +
          ". Still off in places: " + joinAnd(left) + ". No note has covered " + (left.length > 1 ? "those" : "that") + " yet."
      };
    }
    const hint = missesInRow >= 2 ? calibrateStrings.hint : null;
    return option.kind === "vague"
      ? { changed: null, heading: "Nothing to act on.", hint, body: "“" + option.text + "” doesn’t say what to change. This batch is off in the same ways as the last one." }
      : { changed: null, heading: "No note.", hint, body: "Feedback is optional in Juicebox, and the docs strongly encourage it. This batch is off in the same ways as the last one." };
  }

  function sendNote(state, option) {
    if (state.end || !allDecided(state)) return state;
    const told = option.kind === "specific"
      ? points.map(point => point.key).filter(key => key === option.point || state.told.includes(key))
      : state.told;
    const log = [...state.log, {
      batch: state.batch, option,
      decisions: profiles(state).map(profile => ({
        slot: profile.slot, decision: state.decisions[profile.slot], fits: profile.fits,
        inLine: inLine(profile, state.decisions[profile.slot])
      }))
    }];
    const end = told.length === points.length ? "A" : state.batch === LAST_BATCH ? "B" : null;
    if (end) return { ...state, told, log, strip: null, end };
    let misses = 0;
    for (let i = log.length - 1; i >= 0 && log[i].option.kind !== "specific"; i--) misses++;
    return { batch: state.batch + 1, told, decisions: {}, log, strip: changeStrip(option, told, misses), end: null };
  }

  function decisionLine(log) {
    const all = log.flatMap(entry => entry.decisions);
    const n = all.length;
    const m = all.filter(entry => entry.inLine).length;
    const x = all.filter(entry => !entry.fits).length;
    const lines = calibrateStrings.decisions;
    if (all.every(entry => entry.decision === "approve")) return x ? fill(lines.approved, { n, x }) : fill(lines.good, { n });
    if (all.every(entry => entry.decision === "reject")) return fill(lines.rejected, { n, y: n - x });
    return m === n ? fill(lines.good, { n }) : fill(lines.mixed, { m, n });
  }

  function logLine(state, index) {
    const { batch, option } = state.log[index];
    const note = option.kind === "skip" ? "“No note”." : "“" + option.text + "”";
    const effect = option.kind !== "specific" ? (state.end === "B" && index === state.log.length - 1 ? "This was the last batch." : "Next batch: no change.")
      : state.end === "A" && index === state.log.length - 1 ? "Every point in the brief was then covered."
      : state.end === "B" && index === state.log.length - 1 ? "Named in the last batch."
      : "Next batch: on target for " + pointByKey(option.point).phrase + ".";
    return { label: fill(calibrateStrings.batch, { b: batch }) + ":", note, effect };
  }

  function calibrateResult(state) {
    if (!state.end) return null;
    const b = state.log.length;
    const k = state.told.length;
    const missing = points.filter(point => !state.told.includes(point.key)).map(point => point.label);
    const copy = state.end === "A" ? calibrateStrings.endA : calibrateStrings.endB;
    const body = fill(copy.body, { b, k, points: joinAnd(missing) });
    return {
      end: state.end, batches: b, title: copy.title, body,
      spoken: state.end === "A" ? copy.title + " " + body : copy.title + " You named " + k + " of 3 points.",
      shortest: state.end === "A" && b === 3 ? copy.shortest : null,
      decisions: decisionLine(state.log),
      log: state.log.map((entry, index) => logLine(state, index))
    };
  }

  const api = {
    fill, joinAnd,
    outreach: {
      strings: outreachStrings, segments, bodyLayout, fixes, fixOrder, hintOrder,
      start: outreachStart, isFixed, segmentById, segmentText, segmentStatus, segmentLabel, makeFix, clickSegment,
      showOne, remainingFixes, countWords, bodyWords, subjectText, emailText, result: outreachResult, fixAnnouncement
    },
    calibrate: {
      strings: calibrateStrings, points, batches,
      start: calibrateStart, profiles, decide, allDecided, rationale, inLine, noteOptions, sendNote, result: calibrateResult
    }
  };

  root.Calibrated = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
