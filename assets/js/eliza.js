/* ELIZA (Weizenbaum, 1966).

   The original method, unchanged: rank keywords, decompose the input with a
   pattern, reassemble a reply from a template, and reflect the pronouns so the
   user's words come back at them. No model, no network.

   The script is about the research rather than Rogerian therapy, but the
   therapy deflections are kept as fallbacks -- they are the reason ELIZA felt
   alive, and they still carry a conversation when nothing matches.

   Pure: this file touches no DOM. It exposes

       ELIZA.respond(text) -> { text, storm, negate, desert, ego, hack,
                                rgsd, onrub }

   where the booleans say which page effect the matched rule asks for.        */
(function (global) {
  "use strict";

  /* =====================================================================
     ELIZA (Weizenbaum, 1966).
     The original method, unchanged: rank keywords, decompose the input with
     a pattern, reassemble a reply from a template, and reflect the pronouns
     so the user's words come back at them. No model, no network, ~4 KB.
     The script is about my work rather than Rogerian therapy, but the
     therapy deflections are kept as fallbacks -- they are the reason ELIZA
     felt alive, and they still carry a conversation when nothing matches.
     ===================================================================== */

  var reflections = {
    "i": "you", "me": "you", "my": "your", "mine": "yours", "am": "are",
    "i'm": "you are", "i've": "you have", "i'd": "you would",
    "you": "I", "your": "my", "yours": "mine", "you're": "I am",
    "myself": "yourself", "yourself": "myself", "was": "were"
  };

  function reflect(s) {
    return s.trim().toLowerCase().split(/\s+/).map(function (w) {
      var bare = w.replace(/[^a-z']/g, "");
      return reflections[bare] || w;
    }).join(" ").replace(/[.?!]+$/, "");
  }

  // rank: higher wins when several keywords match, so specific papers beat
  // general topics. Scripted from the resume: every entry below is something
  // that is actually on it.
  var rules = [
    // ---- specific work ------------------------------------------------
    { rank: 16, re: /\b(tinker ?bench\w*|harbor|pareto\w*|artificial analysis)\b/, out: [
      "TinkerBench, released by Thinking Machines Lab in December 2026. It measures how well an AI agent can fine-tune a model for a custom task, end to end, on Tinker. I worked on it.",
      "Each task gives the agent a use case, raw data, and 250 dollars of Tinker credits. It picks an open-weight model, builds its own training data and eval, trains, and submits a checkpoint, which is graded on a hidden test set for performance and cost.",
      "The score is Pareto lift: how far the fine-tuned model pushes past the performance and cost of the models it started from. There is no internet during a run, so agents tested months apart are on equal footing.",
      "The best agents improve a model on its task by about 30%, and the result runs at about 1% of a frontier model's inference cost. Ten of the twenty tasks are public, on Harbor Hub and Hugging Face."
    ]},
    { rank: 15, re: /\b(tinker|tinker cookbook)\b/, out: [
      "Tinker is Thinking Machines Lab's API for fine-tuning open-weight models. You control the algorithm and the data; it handles the distributed training.",
      "TinkerBench, which I worked on, hands Tinker to an AI agent and measures how well it fine-tunes a model on its own."
    ]},
    { rank: 14, re: /\b(inkling\w*)\b/, out: [
      "Inkling is Thinking Machines Lab's family of open-weights models. The first one came out in July 2026, trained from scratch, with the full weights released.",
      "Inkling is meant to be a good base to make your own, and you can fine-tune it on Tinker. Ask about TinkerBench for what happens when an agent does the fine-tuning."
    ]},
    { rank: 13, re: /\b(fine.?tun\w*|finetun\w*)\b/, out: [
      "Fine-tuning used to need an ML engineer. TinkerBench asks how well an AI agent can do it instead, on Tinker.",
      "Tinker is Thinking Machines Lab's API for fine-tuning open-weight models. Ask about TinkerBench for the agents that use it."
    ]},
    { rank: 15, re: /\b(rgsd|self.?distill\w*|verifier.?free|without a verifier)\b/, rgsd: true, out: [
      "Rubric-Guided Self-Distillation. The base policy conditioned on the rubric is the teacher; the same weights unconditioned are the student. The teacher distribution is distilled token by token.",
      "An ablation I like: raw rubrics worked better as the teacher signal than self-generated reference answers."
    ]},
    { rank: 15, re: /\b(online rubric\w*|elicit\w*|pairwise)\b/, onrub: true, out: [
      "OnlineRubrics. Criteria are elicited from pairwise comparisons between the current policy and a reference, continuously during training, so the rubric keeps up instead of going stale. ICML 2026.",
      "Static rubrics get hacked and miss criteria that only appear once training is underway. Eliciting online catches those as they emerge.",
      "The criteria that emerged clustered into a few themes: transparency, practicality, organization, and reasoning. Nobody wrote those down in advance.",
    ]},
    { rank: 15, re: /\b(craft|clustering|weak capabilit\w*)\b/, out: [
      "CRAFT pulls capability descriptions out of rubric criteria and clusters them into a hierarchical capability tree.",
      "It scores the model at every node of that tree, then picks the weak ones at whatever level the failure is clearest, and generates fine-tuning data aimed there. Diagnosis before data.",
      "Four open models, finance and legal, checked against thirteen held-out benchmarks."
    ]},
    { rank: 15, re: /\b(pow3r|policy.?aware|rebalanc\w*|rubric weight\w*|reweight\w*|teaches equally)\b/, out: [
      "POW3R, to appear at NeurIPS 2026. Human importance and training utility are not the same thing: a criterion can matter enormously for evaluation and teach the policy nothing, because it is already saturated or still out of reach.",
      "It reweights criteria by rollout-level contrast -- what actually separates this policy\'s outputs right now -- without changing what is being evaluated.",
    ]},
    { rank: 15, re: /\b(mcp|mcp.?atlas)\b/, out: [
      "MCP Atlas: a thousand human-written tasks over 36 real MCP servers and 220 tools, half of them held out.",
      "Tasks never say which server or tool to use, so the agent has to find the right one among things that look alike, chain calls across servers, and read the outputs correctly.",
    ]},
    { rank: 15, re: /\b(swe|swe.?atlas|coding agent\w*|issue resolution)\b/, out: [
      "SWE Atlas covers the parts of the job that are not issue resolution: codebase question answering, writing tests, and refactoring. 284 tasks across the three.",
      "Grading is programmatic checks plus rubric assessment, so it measures engineering quality -- test and refactor completeness, maintainability, codebase hygiene -- not only whether it ran.",
      "Open-weight models do badly on it. Even the strongest models miss subtle edge cases and ignore ordinary engineering practice."
    ]},
    { rank: 15, re: /\b(rsi|recursive|self.?improv\w*)\b/, out: [
      "RSI Bench: whether models can build the next generation of models without us. Mastering the work of frontier AI development is the prerequisite.",
      "Published tasks with their verifiers, graded solver runs, and the traces behind them. In preview at rsi-benchmark.com, and open to contributions.",
      "That was the last thing I worked on at Scale."
    ]},
    { rank: 14, re: /\b(egonormia|social norm\w*|norms|embodied|vision.?language|vlm)\b/, ego: true, out: [
      "EgoNormia: 1,853 multiple-choice questions grounded in egocentric video, asking what a person should do in a scene rather than what happens next. ACL Findings 2025.",
      "Each item scores three things: the action, the justification for it, and which alternatives are sensible at all. Seven norm categories -- safety, privacy, proxemics, politeness, cooperation, coordination, and communication.",
    ]},
    { rank: 14, re: /\b(commonsense|knowledge base|resource)\b/, out: [
      "A commonsense-with-negation resource: over two million if-then triples, built by automatically augmenting existing commonsense corpora with negation. ACL Findings 2026.",
      "Commonsense and negation are both well studied; their intersection was not. Pre-training on the corpora helps models handle the negated version."
    ]},
    { rank: 14, re: /\b(indirect answer\w*|yes.?no question\w*|multilingual|languages)\b/, out: [
      "Early work on interpreting indirect answers to yes-no questions across eight languages, at EMNLP Findings 2023."
    ]},
    { rank: 14, re: /\b(semeval|machine.?generated|ai.?generated|hallucinat\w*)\b/, out: [
      "Two SemEval 2024 shared tasks from my Arizona days: spotting machine-generated text with a triplet-loss similarity model, and catching hallucinations with LLMs, NLI and cosine similarity."
    ]},

    // ---- themes -------------------------------------------------------
    { rank: 12, re: /\b(rubric|rubrics)\b/, storm: true, out: [
      "Rubrics are how I get a reward signal where you cannot check correctness automatically. What would you want to grade?",
      "I worked on eliciting rubrics online, while the policy is still improving. Static rubrics go stale fast.",
      "A rubric is only as good as the verifier reading it. That is most of the problem."
    ]},
    { rank: 12, re: /\b(reward.?hack\w*|hacking|exploit\w*|gaming)\b/, hack: true, out: [
      "From the NeurIPS 2026 paper: train against a weak verifier, evaluate against a panel of three independent frontier judges, and the two come apart: training reward climbs while the panel barely moves.",
      "Two different things get called reward hacking. The verifier credits criteria the panel rejects -- that is verifier failure. Or a strong verifier prefers answers rubric-free judges rate worse overall -- that is the rubric design itself.",
      "Under the weak verifier the exploitation rate climbed from 39% to 65% on medical. Stronger verification cut it to the high teens, but did not remove it.",
      "There is a verifier-free diagnostic in there too, the self-internalization gap, read off the policy\'s own log-probabilities. It tracks reference quality and tells you when the policy has stopped actually improving."
    ]},
    { rank: 12, re: /\b(negation|negat\w+|\bnot\b|nothing|never)\b/, negate: true, out: [
      "Negation is where I started. Models handle 'not' badly, and two papers went into making encoder models less bad at it.",
      "You negated something. I am contractually obliged to react."
    ]},
    // after negation, so a question naming both still gets the negation effect
    { rank: 12, re: /\b(paraphras\w*|affirmative)\b/, out: [
      "Rewriting negated sentences in affirmative terms turns out to help models understand the negation. ACL 2024."
    ]},
    { rank: 11, re: /\b(rl|reinforcement|grpo|ppo|rlhf|rlvr|post.?train\w*|distill\w*|sft)\b/, out: [
      "Post-training, mostly. RLVR works when correctness is checkable; my work is about the rest of the time.",
      "Rubric-based RL, reward modelling, and self-distillation are the through-line."
    ]},
    { rank: 11, re: /\b(benchmark\w*|eval\w*|agent\w*|tool.?use)\b/, out: [
      "Evaluation is the bottleneck. Most agent benchmarks are easier than the capability they claim to measure.",
      "The latest one I worked on is TinkerBench: can an agent fine-tune a model for a custom task? Before that, RSI Bench, SWE Atlas, MCP Atlas, and EgoNormia."
    ]},
    { rank: 11, re: /\b(data|annotation|pipeline|taxonomy|quality)\b/, out: [
      "I have built data-collection pipelines end to end: taxonomy, verification, annotation guidelines, quality metrics, failure analysis."
    ]},

    // ---- affiliations -------------------------------------------------
    { rank: 10, re: /\b(thinking ?machines|thinky|thinkymachines|tml)\b/, out: [
      "Thinking Machines Lab is an AI research and product company. I am a Member of Technical Staff there, working on evaluation.",
      "At Thinking Machines Lab I work on evaluation. Most recently that was TinkerBench, on how well AI agents can fine-tune a model for a custom task.",
      "The lab makes Tinker, an API for fine-tuning open-weight models, and Inkling, its open-weights model family. I mostly measure things.",
      "Thinky is what people call Thinking Machines Lab. On X it is @thinkymachines."
    ]},
    { rank: 10, re: /\b(scale ?ai|scale)\b/, out: [
      "I was a Research Scientist at Scale AI, on post-training and evaluation. Before that I interned there on the same team.",
      "At Scale I worked on rubric-based rewards, self-distillation, and agent benchmarks."
    ]},
    { rank: 10, re: /\b(stanford|salt|sail|diyi)\b/, ego: true, out: [
      "Stanford's SALT Lab, advised by Diyi Yang. That work became EgoNormia."
    ]},
    { rank: 10, re: /\b(arizona|blanco|clu|undergrad|degree|studied|school|education|university)\b/, desert: true, out: [
      "B.S. in Computer Science, minor in Mathematics, University of Arizona. I was in the CLU Lab with Eduardo Blanco.",
      "Arizona is where the negation work started, as an undergraduate research assistant."
    ]},
    // after the places above, so "what did you work on at Scale" gets Scale
    { rank: 10, re: /\b(work|working|company|job title|role|currently|these days|lately|right now|what'?s new|new projects?)\b/, out: [
      "Evaluation at Thinking Machines Lab. Most recently TinkerBench, a benchmark for how well AI agents can fine-tune a model on Tinker.",
      "Member of Technical Staff at Thinking Machines Lab. Before that, Scale AI, on post-training and evaluation.",
      "TinkerBench came out in December. Ask about it, or about the earlier work: rubrics, reward hacking, RSI Bench."
    ]},
    { rank: 10, re: /\b(teach\w*|ta\b|course|student\w*|discrete math)\b/, out: [
      "I was head TA and course coordinator for discrete mathematics across five semesters, around a hundred students a term."
    ]},
    { rank: 10, re: /\b(review\w*|neurips|iclr|colm|icwsm|arr|service|program committee)\b/, out: [
      "I review for NeurIPS, ICML, ICLR, COLM, ACL Rolling Review, ACL SRW and ICWSM."
    ]},
    { rank: 10, re: /\b(paper|papers|publication|publications|arxiv|research|write|written)\b/, out: [
      "The publications link above has all of them. Anything specific -- rubrics, reward hacking, negation, benchmarks?",
      "Recent work is rubric-based RL and agent evaluation. Earlier work is negation robustness."
    ]},

    // ---- meta ---------------------------------------------------------
    { rank: 9, re: /\b(hire|hiring|job|recruit\w*|opportunit\w*|interview|available)\b/, out: [
      "That is a question for Mohammad, not for me. His email is above.",
      "I only know the research. The email link reaches Mohammad, who knows the rest."
    ]},
    { rank: 9, re: /\b(resume|cv)\b/, out: [
      "There is a resume and a longer CV. The publications link covers most of what is in them."
    ]},
    { rank: 9, re: /\b(contact|email|reach|talk to)\b/, out: [
      "mhrmhr2004@gmail.com, the Email link above. It is the fastest way."
    ]},
    { rank: 9, re: /\b(eliza|bot|robot|real person|are you (a )?(human|ai|real)|chatgpt|gpt|claude|llm|model)\b/, out: [
      "I am ELIZA, from 1966. No model, no network -- just pattern matching in your browser.",
      "Weizenbaum wrote me to show how little it takes to seem understanding. His point still stands.",
      "I am not a language model. I am about a hundred regular expressions with good manners."
    ]},
    { rank: 10, re: /\b(mohammad|mohammadhossein|rezaei)\b/, out: [
      "Mohammad. MohammadHossein Rezaei in full: one given name, not two, though most people shorten it.",
      "Mohammad is a Member of Technical Staff at Thinking Machines Lab. Before that, he was at Scale AI, working on post-training and evaluation.",
      "That is whose site this is. He works on evaluation at Thinking Machines Lab, most recently TinkerBench. Before that: rubrics as reward signal, reward hacking, and negation. Ask about any of them.",
      "Mohammad wrote the bio above. I only paraphrase it, and not always well."
    ]},
    { rank: 8, re: /\b(who are you|your name|whoami|about you|tell me about)\b/, out: [
      "This is Mohammad's site. I am ELIZA, standing in for him at the prompt."
    ]},
    { rank: 8, re: /\b(hello|hi|hey|yo|good (morning|evening))\b/, out: [
      "Hello. Ask me about TinkerBench, rubrics, or reward hacking.",
      "Hi. Try 'thinking machines', 'rubrics', or 'help'."
    ]},
    { rank: 7, re: /\bhow are you\b/, out: [
      "Deterministic, which is a kind of contentment.",
      "The same as in 1966."
    ]},
    { rank: 7, re: /\b(thank|thanks|cool|nice|awesome|great|love)\b/, out: [
      "You are welcome.",
      "Glad you think so."
    ]},

    // ---- classic ELIZA fallthrough ------------------------------------
    { rank: 6, re: /\bi (?:am|'m) (.+)/, out: [
      "How long have you been $1?",
      "Do you enjoy being $1?"
    ]},
    { rank: 6, re: /\bi (?:need|want) (.+)/, out: [
      "Why do you need $1?",
      "What would it change if you had $1?"
    ]},
    { rank: 6, re: /\bi (?:think|believe|feel) (.+)/, out: [
      "What makes you think $1?",
      "Does it bother you that $1?"
    ]},
    { rank: 5, re: /\b(can|could|would) you (.+)/, out: [
      "What makes you ask whether I could $2?",
      "Perhaps. Would it matter to you if I could $2?"
    ]},
    { rank: 5, re: /\bwhy\b/, out: [
      "Why do you think?",
      "Say more about why that matters to you."
    ]},
    { rank: 4, re: /\?\s*$/, out: [
      "Good question. Try a keyword: tinkerbench, thinking machines, rubrics, reward hacking, negation, benchmarks.",
      "I only know a few things well. Ask about the research."
    ]}
  ];

  var fallbacks = [
    "Go on.",
    "Tell me more.",
    "I am not sure I follow. Ask me about TinkerBench, rubrics, reward hacking, or negation.",
    "What does that suggest to you?",
    "Say more."
  ];

  var lastUsed = {};   // avoid repeating the same reply for a keyword

  function pick(list, key) {
    var i = (lastUsed[key] === undefined ? -1 : lastUsed[key]) + 1;
    if (i >= list.length) i = 0;
    lastUsed[key] = i;
    return list[i];
  }

  function respond(text) {
    var t = " " + text.toLowerCase().replace(/\s+/g, " ").trim() + " ";
    var best = null, bestMatch = null;

    for (var i = 0; i < rules.length; i++) {
      var m = t.match(rules[i].re);
      if (m && (!best || rules[i].rank > best.rank)) { best = rules[i]; bestMatch = m; }
    }
    if (!best) return { text: pick(fallbacks, "_fb"), negate: false, storm: false, desert: false, ego: false, hack: false, rgsd: false, onrub: false };

    var out = pick(best.out, String(best.rank) + best.re.source);
    return {
      text: out.replace(/\$(\d)/g, function (_, n) {
        return reflect(bestMatch[Number(n)] || "");
      }),
      negate: !!best.negate,
      storm:  !!best.storm,
      desert: !!best.desert,
      ego:    !!best.ego,
      hack:   !!best.hack,
      rgsd:   !!best.rgsd,
      onrub:  !!best.onrub
    };
  }

  global.ELIZA = { respond: respond };
})(window);
