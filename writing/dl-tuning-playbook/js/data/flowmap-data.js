/* Process flowchart for Notes on the Deep Learning Tuning Playbook, drawn by /assets/blog/js/flowmap.js.
 * The four stages of a tuning round (ask, run, read, decide) form a clockwise loop in the middle.
 * Setup comes before the loop on the left, finishing up is below it, and the panel on the right
 * collects the things that can hold a study back, each with its own fix and a way back in.
 * Steps marked fix: true are fixes for a bottleneck. Every entry in a step's next list needs an edge.
 */
(function (global) {
  'use strict';
  var Blog = global.Blog = global.TP = global.Blog || global.TP || {};

  var TERRITORIES = [
    {
      id: "setup",
      n: "",
      name: "Before the loop",
      tone: "plain",
      posts: "",
      x: 14,
      y: 14,
      w: 380,
      h: 512
    },
    {
      id: "goal",
      n: 1,
      name: "Ask",
      tone: "loop",
      posts: "",
      x: 434,
      y: 14,
      w: 192,
      h: 206
    },
    {
      id: "design",
      n: 2,
      name: "Run",
      tone: "loop",
      posts: "",
      x: 676,
      y: 14,
      w: 192,
      h: 206
    },
    {
      id: "read",
      n: 3,
      name: "Read",
      tone: "loop",
      posts: "",
      x: 676,
      y: 318,
      w: 192,
      h: 406
    },
    {
      id: "fix",
      n: "",
      name: "What is holding the study back?",
      tone: "fourth",
      posts: "",
      x: 900,
      y: 258,
      w: 398,
      h: 404
    },
    {
      id: "decide",
      n: 4,
      name: "Decide",
      tone: "loop",
      posts: "",
      x: 434,
      y: 248,
      w: 192,
      h: 476
    },
    {
      id: "finish",
      n: "",
      name: "After the loop",
      tone: "plain",
      posts: "",
      x: 14,
      y: 560,
      w: 380,
      h: 164
    }
  ];

  var ENTRIES = [
    {
      id: "setup",
      label: "Starting a project",
      step: "d_baseline",
      desc: "Get a baseline and a batch size"
    },
    {
      id: "round",
      label: "Planning a round",
      step: "p_goal",
      desc: "Choose a question and design the study"
    },
    {
      id: "debug",
      label: "Reading a study",
      step: "r_curves",
      desc: "Check the results before you trust them"
    },
    {
      id: "finish",
      label: "Finishing up",
      step: "p_bo",
      desc: "Final tuning, long runs and the test set"
    }
  ];

  /* Shortcuts for a reader who already knows what is going wrong. */
  var LIMITS = [
    {
      label: "Slow data loading",
      step: "s_pipe"
    },
    {
      label: "Not enough compute",
      step: "h_bound"
    },
    {
      label: "Runs that blow up",
      step: "r_instab"
    },
    {
      label: "Overfitting",
      step: "f_overfit"
    },
    {
      label: "The search range",
      step: "f_range"
    },
    {
      label: "Too few trials",
      step: "f_more"
    },
    {
      label: "Noisy scores",
      step: "d_adopt"
    }
  ];

  var STEPS = [
    {
      id: "d_baseline",
      phase: "setup",
      kind: "decision",
      posts: [
        2
      ],
      entry: "setup",
      label: [
        "Do you have a",
        "working baseline?"
      ],
      title: "Do you already have a working baseline?",
      what: "If you are starting from scratch, the first job is a simple, fast configuration that trains without errors and does better than chance. If you already have one, you can go straight to choosing a batch size.",
      pb: {
        text: "The Playbook starts from the point where you already have a pipeline that trains and gives reasonable results.",
        anchor: "guide-for-starting-a-new-project"
      },
      links: [
        {
          post: 2,
          hash: "assumptions",
          label: "Decisions made once"
        },
        {
          post: 2,
          hash: "initial",
          label: "A simple first configuration"
        }
      ],
      next: [
        {
          answer: "No",
          target: "s_arch",
          label: "Build a simple one first"
        },
        {
          answer: "Yes",
          target: "s_batch",
          label: "Choose a batch size"
        }
      ]
    },
    {
      id: "s_arch",
      phase: "setup",
      kind: "action",
      posts: [
        2
      ],
      label: [
        "Proven model &",
        "popular optimizer"
      ],
      title: "Start with a known model and a popular optimizer",
      what: "Start from a model family that is known to work on a similar problem and train it with a common optimizer, such as SGD with momentum or Adam. You can always try something custom later, once you have a baseline to compare it against.",
      pb: {
        text: "When you start a new project, try to reuse a model that already works.",
        anchor: "choosing-the-model-architecture"
      },
      links: [
        {
          post: 2,
          hash: "architecture",
          label: "Start from an architecture that already works"
        },
        {
          post: 2,
          hash: "bitter-lesson",
          label: "Reuse, adapt or build?"
        },
        {
          post: 2,
          hash: "optimizer",
          label: "Choosing an optimizer"
        }
      ],
      next: [
        {
          target: "s_batch"
        }
      ]
    },
    {
      id: "s_batch",
      phase: "setup",
      kind: "action",
      posts: [
        3
      ],
      label: [
        "Time a few steps",
        "at each batch size"
      ],
      title: "Time a few training steps at each batch size",
      what: "Double the batch size until you run out of memory, and time a few steps at each size. As long as you retune the learning rate and regularization, the batch size mostly changes how fast you train and has little effect on how good the final model can be.",
      pb: {
        text: "The batch size sets the training speed and shouldn't be used to tune the validation score directly.",
        anchor: "choosing-the-batch-size"
      },
      links: [
        {
          post: 3,
          hash: "feasible",
          label: "Timing a few steps"
        },
        {
          post: 3,
          hash: "training-time",
          label: "Putting the two together"
        }
      ],
      next: [
        {
          target: "d_bottle"
        }
      ]
    },
    {
      id: "d_bottle",
      phase: "setup",
      kind: "decision",
      posts: [
        3,
        "B"
      ],
      label: [
        "Does speed double",
        "with batch size?"
      ],
      title: "Does training speed double when the batch size doubles?",
      what: "Until the accelerator is fully busy, doubling the batch size should give you about twice as many examples per second. If the speed levels off before you run out of memory, something may be holding the accelerator back.",
      pb: {
        text: "If throughput stops growing before the accelerator is full, it could be loading data or synchronizing between machines.",
        anchor: "determining-the-feasible-batch-sizes-and-estimating-training-throughput"
      },
      links: [
        {
          post: 3,
          hash: "feasible",
          label: "Timing a few steps"
        },
        {
          post: "B",
          hash: "pipeline",
          label: "Where does the accelerator wait?"
        }
      ],
      next: [
        {
          answer: "No",
          target: "d_wait",
          label: "Find out what it is waiting for"
        },
        {
          answer: "Yes",
          target: "s_ready",
          label: "Lock in the batch size"
        }
      ]
    },
    {
      id: "d_wait",
      phase: "setup",
      kind: "decision",
      posts: [
        "B"
      ],
      label: [
        "Is it waiting",
        "for data?"
      ],
      title: "Is the accelerator waiting for data?",
      what: "A profiler will show gaps where the accelerator sits idle between steps. A quick check without one is to feed the same cached batch over and over. If training gets much faster, the input pipeline is the bottleneck.",
      pb: {
        text: "A profiler is the most reliable way to find out whether you're waiting for data.",
        anchor: "optimizing-the-input-pipeline"
      },
      links: [
        {
          post: "B",
          hash: "pipeline",
          label: "Where does the accelerator wait?"
        }
      ],
      next: [
        {
          answer: "Yes",
          target: "s_pipe",
          label: "Speed up data loading"
        },
        {
          answer: "No",
          target: "s_sync",
          label: "Look at evaluation and syncing"
        }
      ]
    },
    {
      id: "s_pipe",
      phase: "setup",
      kind: "action",
      posts: [
        "B"
      ],
      label: [
        "Speed up",
        "data loading"
      ],
      title: "Speed up data loading",
      what: "Load and preprocess batches in the background while the accelerator works, move slow preprocessing offline, and store the data somewhere fast. Then time the batch sizes again, because the best one may have changed.",
      pb: {
        text: "Common causes are slow storage, expensive preprocessing, and not loading batches ahead of time.",
        anchor: "optimizing-the-input-pipeline"
      },
      links: [
        {
          post: "B",
          hash: "pipeline",
          label: "Where does the accelerator wait?"
        }
      ],
      next: [
        {
          target: "s_batch",
          label: "Time the batch sizes again"
        }
      ],
      fix: true
    },
    {
      id: "s_sync",
      phase: "setup",
      kind: "action",
      fix: true,
      posts: [
        "B"
      ],
      label: [
        "Speed up evaluation",
        "or syncing"
      ],
      title: "Speed up evaluation or multi-host syncing",
      what: "If data is not the problem, look for time spent on evaluation, on saving checkpoints, or on machines waiting for each other. It is also possible that the accelerator is simply full, in which case a bigger batch won't help and you can move on with the batch size you have.",
      pb: {
        text: "Evaluations are cheapest at regular step intervals, with a batch size as large as will fit.",
        anchor: "evaluating-model-performance"
      },
      links: [
        {
          post: "B",
          hash: "evaluation",
          label: "Evaluating during training"
        },
        {
          post: "B",
          hash: "multihost",
          label: "Training on several machines"
        }
      ],
      next: [
        {
          answer: "Something was slow",
          target: "s_batch",
          label: "Time the batch sizes again"
        },
        {
          answer: "The GPU is full",
          target: "s_ready",
          label: "Lock in the batch size"
        }
      ]
    },
    {
      id: "s_ready",
      phase: "setup",
      kind: "action",
      posts: [
        2,
        3,
        "B"
      ],
      label: [
        "Fix the batch size,",
        "start logging runs"
      ],
      title: "Fix the batch size and start logging runs",
      what: "Use the largest batch size that still made training faster, and leave it alone from here on, because changing it later means retuning the optimizer. This is also a good time to set up regular evaluation, saved checkpoints, and a log of every run.",
      pb: {
        text: "Most optimizer and regularization settings have to be retuned when the batch size changes.",
        anchor: "changing-the-batch-size-requires-re-tuning-most-hyperparameters"
      },
      links: [
        {
          post: 3,
          hash: "controls",
          label: "What the batch size controls"
        },
        {
          post: 3,
          hash: "retuning",
          label: "Retuning after a change"
        },
        {
          post: "B",
          hash: "evaluation",
          label: "Evaluating during training"
        },
        {
          post: "B",
          hash: "checkpoints",
          label: "Keeping the best checkpoints"
        },
        {
          post: 2,
          hash: "tracking",
          label: "Experiment tracking"
        }
      ],
      next: [
        {
          target: "d_compute",
          label: "Set training horizon"
        }
      ]
    },
    {
      id: "d_compute",
      phase: "setup",
      kind: "decision",
      posts: [
        4
      ],
      label: [
        "Is compute your",
        "bottleneck?"
      ],
      title: "Is compute the thing limiting how long you train?",
      what: "If you can afford to train until the validation score stops improving, compute isn't your bottleneck. If longer runs keep getting better and you have to stop because of time or cost, it is.",
      pb: {
        text: "The Playbook has different advice for when you can train for as long as you like and for when you can't.",
        anchor: "determining-the-number-of-steps-for-each-training-run"
      },
      links: [
        {
          post: 4,
          hash: "regimes",
          label: "Is compute what's limiting you?"
        }
      ],
      next: [
        {
          answer: "No",
          target: "h_notbound",
          label: "Not compute-bound"
        },
        {
          answer: "Yes",
          target: "h_bound",
          label: "Compute-bound"
        }
      ]
    },
    {
      id: "h_notbound",
      phase: "setup",
      kind: "action",
      posts: [
        4
      ],
      label: [
        "Pick one budget",
        "for every trial"
      ],
      title: "Pick one step budget for every trial",
      what: "Choose enough steps for every reasonable configuration to reach its best score, and give each trial in a study the same number so that the comparison is fair. You can shorten the budget later if the best checkpoints keep showing up early.",
      pb: {
        text: "Train for long enough to reach the best result, without wasting steps after that.",
        anchor: "deciding-how-long-to-train-when-training-is-not-compute-bound"
      },
      links: [
        {
          post: 4,
          hash: "not-bound",
          label: "Why every trial gets the same number of steps"
        },
        {
          post: 4,
          hash: "sweep",
          label: "Getting a first value"
        },
        {
          post: 4,
          hash: "refine",
          label: "Looking at where the best checkpoints fall"
        }
      ],
      next: [
        {
          target: "p_goal",
          label: "Start the first round"
        }
      ]
    },
    {
      id: "h_bound",
      phase: "setup",
      kind: "action",
      posts: [
        4
      ],
      label: [
        "Explore with",
        "shorter runs"
      ],
      title: "Explore with shorter runs",
      what: "Do most of your tuning with runs that are shorter than the final one, and save the full length for the one or two configurations you trust most at the end.",
      pb: {
        text: "Tune in rounds, starting with short runs and making them longer as you narrow things down.",
        anchor: "deciding-how-long-to-train-when-training-is-compute-bound"
      },
      links: [
        {
          post: 4,
          hash: "bound",
          label: "If you're limited by compute"
        },
        {
          post: 4,
          hash: "schedules",
          label: "Learning-rate schedules"
        }
      ],
      next: [
        {
          target: "p_goal",
          label: "Start the first round"
        }
      ],
      fix: true
    },
    {
      id: "p_goal",
      phase: "goal",
      kind: "action",
      posts: [
        1
      ],
      entry: "round",
      label: [
        "Ask one narrow",
        "question"
      ],
      title: "Pick one narrow question for this round",
      what: "Something like \"does weight decay help?\" is about the right size. If a round tries to answer several questions at once, it gets hard to tell which change was responsible for the result.",
      pb: {
        text: "Each round of experiments should have a clear goal that is narrow enough to make progress on.",
        anchor: "choosing-the-goal-for-the-next-round-of-experiments"
      },
      links: [
        {
          post: 1,
          hash: "incremental",
          label: "Why not change everything at once?"
        }
      ],
      next: [
        {
          target: "p_roles",
          label: "Decide what to compare"
        }
      ]
    },
    {
      id: "p_roles",
      phase: "goal",
      kind: "action",
      posts: [
        1
      ],
      label: [
        "Sort settings into",
        "three roles"
      ],
      title: "Decide which settings to compare, retune, and leave fixed",
      what: "The setting you are asking about is the scientific one. Settings that have to be retuned to keep the comparison fair, which nearly always includes the learning rate, are nuisance settings. Everything else stays fixed for this round.",
      pb: {
        text: "Which role a hyperparameter plays depends on the question you're asking in this round.",
        anchor: "identifying-scientific-nuisance-and-fixed-hyperparameters"
      },
      links: [
        {
          post: 1,
          hash: "roles",
          label: "Making a fair comparison"
        }
      ],
      next: [
        {
          target: "p_space"
        }
      ]
    },
    {
      id: "p_space",
      phase: "design",
      kind: "action",
      posts: [
        5
      ],
      label: [
        "Set ranges &",
        "trial budget"
      ],
      title: "Set the ranges and the number of trials",
      what: "With a fixed number of trials, you have to balance how many candidates you compare, how wide the ranges are, and how many trials land in each part of them. Learning rates should usually be searched on a log scale.",
      pb: {
        text: "More candidates, wider ranges, and denser sampling all compete for the same trials.",
        anchor: "striking-a-balance-between-informative-and-affordable-experiments"
      },
      links: [
        {
          post: 5,
          hash: "budget",
          label: "Splitting up a limited number of trials"
        },
        {
          post: 5,
          hash: "trials",
          label: "How many trials are enough"
        }
      ],
      next: [
        {
          target: "p_qrand"
        }
      ]
    },
    {
      id: "p_qrand",
      phase: "design",
      kind: "action",
      posts: [
        2,
        5,
        6
      ],
      label: [
        "Run a quasi-",
        "random search"
      ],
      title: "Run a quasi-random search",
      what: "Quasi-random points are spread out more evenly than random ones and don't waste trials the way a grid does. Score each trial by its best saved checkpoint, since the last step can be unlucky.",
      pb: {
        text: "Quasi-random search is a good default while you're still exploring, because the results are easy to analyze afterward.",
        anchor: "why-use-quasi-random-search-instead-of-more-sophisticated-black-box-optimization-algorithms-during-the-exploration-phase-of-tuning"
      },
      links: [
        {
          post: 5,
          hash: "quasi-random",
          label: "What a grid wastes"
        },
        {
          post: 2,
          hash: "trial-result",
          label: "What one run's score is"
        },
        {
          post: 6,
          hash: "boundaries",
          label: "Are the best trials at the edge of the search?"
        }
      ],
      next: [
        {
          target: "r_curves",
          label: "Inspect the completed study"
        }
      ]
    },
    {
      id: "r_curves",
      phase: "read",
      kind: "decision",
      posts: [
        6
      ],
      entry: "debug",
      label: [
        "Do the training",
        "curves look OK?"
      ],
      title: "Do the training curves of the best trials look healthy?",
      what: "Look at the training and validation curves of the best few trials before reading anything else into the study. A problem here can change which candidate looks best.",
      pb: {
        text: "Always look at the training curves of at least the best few trials.",
        anchor: "examining-the-training-curves"
      },
      links: [
        {
          post: 6,
          hash: "curves",
          label: "What the training curves show"
        }
      ],
      next: [
        {
          answer: "Yes",
          target: "r_space",
          label: "Check the search range"
        },
        {
          answer: "No",
          target: "d_symptom",
          label: "Work out what is wrong"
        }
      ]
    },
    {
      id: "d_symptom",
      phase: "fix",
      kind: "decision",
      posts: [6, 7],
      label: [
        "What do the",
        "curves do?"
      ],
      title: "What do the unhealthy curves do?",
      what: "Most problems show up in one of three ways, and each has its own fix.",
      pb: {
        text: "Overfitting, noisy steps, and runs that are still improving at the end all show up in the training curves.",
        anchor: "examining-the-training-curves"
      },
      links: [
        {
          post: 6,
          hash: "curves",
          label: "What the training curves show"
        },
        {
          post: 7,
          hash: "diagnosis",
          label: "Identifying an unstable workload"
        }
      ],
      next: [
        {
          answer: "The loss spikes",
          target: "r_instab",
          label: "Stabilize training"
        },
        {
          answer: "Validation gets worse",
          target: "f_overfit",
          label: "Regularize"
        },
        {
          answer: "Still improving at the end",
          target: "f_steps",
          label: "Change the step budget"
        }
      ]
    },
    {
      id: "r_instab",
      phase: "fix",
      kind: "action",
      posts: [
        7
      ],
      label: [
        "Add warmup",
        "or clipping"
      ],
      title: "Add warmup or gradient clipping",
      what: "If the loss blows up near the start, try warmup. If it blows up in the middle, try gradient clipping. This only matters if it is keeping you from using a learning rate you would otherwise want.",
      pb: {
        text: "Fix optimization problems before you try anything else.",
        anchor: "how-can-optimization-failures-be-debugged-and-mitigated"
      },
      links: [
        {
          post: 7,
          hash: "what",
          label: "When an instability matters"
        },
        {
          post: 7,
          hash: "warmup",
          label: "Learning-rate warmup"
        },
        {
          post: 7,
          hash: "clipping",
          label: "Gradient clipping"
        },
        {
          post: 7,
          hash: "modern-stabilizers",
          label: "Stabilizing large transformers and low precision"
        }
      ],
      next: [
        {
          target: "p_qrand",
          label: "Re-run the study"
        }
      ],
      fix: true
    },
    {
      id: "f_overfit",
      phase: "fix",
      kind: "action",
      fix: true,
      posts: [
        6
      ],
      label: [
        "Add or tune",
        "regularization"
      ],
      title: "Add or tune regularization",
      what: "If validation error goes back up while training loss keeps falling, the model is overfitting. Adjust the regularization you have, or add some, and rerun the study before you compare candidates. Otherwise the winner may just be the one that overfits least.",
      pb: {
        text: "If the best trials overfit, deal with that before comparing the scientific settings.",
        anchor: "examining-the-training-curves"
      },
      links: [
        {
          post: 6,
          hash: "curves",
          label: "What the training curves show"
        }
      ],
      next: [
        {
          target: "p_qrand",
          label: "Rerun the study"
        }
      ]
    },
    {
      id: "f_steps",
      phase: "fix",
      kind: "action",
      fix: true,
      posts: [
        4
      ],
      label: [
        "Change the",
        "step budget"
      ],
      title: "Change the step budget",
      what: "If the best trials are still improving on their last step, the budget is probably too short, at least for some candidates. If they all peak early, you can shorten it and afford more trials.",
      pb: {
        text: "When the best checkpoints come very early or very late, the number of training steps probably needs to change.",
        anchor: "examining-the-training-curves"
      },
      links: [
        {
          post: 4,
          hash: "refine",
          label: "Looking at where the best checkpoints fall"
        },
        {
          post: 4,
          hash: "bound",
          label: "If you're limited by compute"
        }
      ],
      next: [
        {
          target: "p_qrand",
          label: "Rerun the study"
        }
      ]
    },
    {
      id: "r_space",
      phase: "read",
      kind: "decision",
      posts: [
        6
      ],
      label: [
        "Are the best trials",
        "clear of the edges?"
      ],
      title: "Are the best trials clear of the edges of the search range?",
      what: "Plot the score against each setting you searched. If the best trials bunch up at one end of the range, there may be something better just outside it.",
      pb: {
        text: "A search space is suspicious if its best point is close to the edge.",
        anchor: "identifying-bad-search-space-boundaries"
      },
      links: [
        {
          post: 6,
          hash: "boundaries",
          label: "Are the best trials at the edge of the search?"
        }
      ],
      next: [
        {
          answer: "Yes",
          target: "d_dense",
          label: "Check the sampling"
        },
        {
          answer: "No",
          target: "f_range",
          label: "Move the range"
        }
      ]
    },
    {
      id: "f_range",
      phase: "fix",
      kind: "action",
      fix: true,
      posts: [6, 7],
      label: [
        "Move or widen",
        "the range"
      ],
      title: "Move or widen the search range",
      what: "Extend the range past the edge where the best trials sit and rerun. If what lies past that edge is a row of diverged runs, a wider range will not help, and you should treat it as an instability instead.",
      pb: {
        text: "Keep expanding the range until the best point is no longer near the edge.",
        anchor: "identifying-bad-search-space-boundaries"
      },
      links: [
        {
          post: 6,
          hash: "boundaries",
          label: "Are the best trials at the edge of the search?"
        },
        {
          post: 7,
          hash: "what",
          label: "When an instability matters"
        }
      ],
      next: [
        {
          target: "p_qrand",
          label: "Rerun the study"
        }
      ]
    },
    {
      id: "d_dense",
      phase: "read",
      kind: "decision",
      posts: [
        6
      ],
      label: [
        "Are there enough",
        "good trials?"
      ],
      title: "Are there enough trials near the best one?",
      what: "If only one or two trials landed in the good region, the best score is partly luck, and a few more trials could easily change the answer.",
      pb: {
        text: "It's hard to know for sure whether you've sampled densely enough, so run more trials when you can afford to.",
        anchor: "not-sampling-enough-points-in-the-search-space"
      },
      links: [
        {
          post: 6,
          hash: "density",
          label: "Are there enough trials near the best one?"
        }
      ],
      next: [
        {
          answer: "Yes",
          target: "r_iso",
          label: "Compare the candidates"
        },
        {
          answer: "No",
          target: "f_more",
          label: "Get more trials"
        }
      ]
    },
    {
      id: "f_more",
      phase: "fix",
      kind: "action",
      fix: true,
      posts: [5, 6],
      label: [
        "Run more trials,",
        "or compare less"
      ],
      title: "Run more trials, or compare fewer things",
      what: "If you cannot afford more trials, ask for less: compare fewer candidates, or narrow the ranges you have already learned about.",
      pb: {
        text: "If you can't afford to cover everything, compare fewer things or accept a less certain answer.",
        anchor: "striking-a-balance-between-informative-and-affordable-experiments"
      },
      links: [
        {
          post: 5,
          hash: "budget",
          label: "Splitting up a limited number of trials"
        },
        {
          post: 6,
          hash: "density",
          label: "Are there enough trials near the best one?"
        }
      ],
      next: [
        {
          target: "p_qrand",
          label: "Rerun the study"
        }
      ]
    },
    {
      id: "r_iso",
      phase: "read",
      kind: "action",
      posts: [
        6
      ],
      label: [
        "Compare the",
        "candidates"
      ],
      title: "Compare the candidates with an isolation plot",
      what: "For each value of the setting you are testing, plot the best score you found across everything else. This compares each candidate at its own best learning rate and not at one that happens to favor one of them.",
      pb: {
        text: "An isolation plot compares the best trial for each value of the scientific setting.",
        anchor: "detecting-whether-a-change-is-useful-with-isolation-plots"
      },
      links: [
        {
          post: 6,
          hash: "isolation",
          label: "Comparing settings with an isolation plot"
        },
        {
          post: 6,
          hash: "baseline",
          label: "Tune the baseline just as well"
        }
      ],
      next: [
        {
          target: "d_adopt",
          label: "Decide on adoption"
        }
      ]
    },
    {
      id: "d_adopt",
      phase: "decide",
      kind: "decision",
      posts: [
        8
      ],
      label: [
        "Is the gain bigger",
        "than the noise?"
      ],
      title: "Is the gain bigger than run-to-run noise?",
      what: "Train the winner and the baseline again a few times each with new random seeds. If the gap between them is about the size of the spread, you have not learned that the change helps.",
      pb: {
        text: "Take run-to-run variation into account, but don't wait until you're completely certain.",
        anchor: "determining-whether-to-adopt-a-training-pipeline-change-or-hyperparameter-configuration"
      },
      links: [
        {
          post: 8,
          hash: "variance",
          label: "Where the noise comes from"
        },
        {
          post: 8,
          hash: "reruns",
          label: "Rerunning the winner and the baseline"
        }
      ],
      next: [
        {
          answer: "Yes",
          target: "d_worth",
          label: "Weigh the cost"
        },
        {
          answer: "No",
          target: "d_no",
          label: "Keep the baseline"
        }
      ]
    },
    {
      id: "d_worth",
      phase: "decide",
      kind: "decision",
      posts: [
        8
      ],
      label: [
        "Is it worth the",
        "extra complexity?"
      ],
      title: "Is the gain worth the extra complexity?",
      what: "A real improvement can still cost more than it is worth if it adds a lot of code, slows down training, or gives you more settings to tune in every later round.",
      pb: {
        text: "An improvement should outweigh any complexity that it adds.",
        anchor: "determining-whether-to-adopt-a-training-pipeline-change-or-hyperparameter-configuration"
      },
      links: [
        {
          post: 8,
          hash: "adopt",
          label: "Deciding whether the gain is worth it"
        }
      ],
      next: [
        {
          answer: "Yes",
          target: "d_yes",
          label: "Adopt the change"
        },
        {
          answer: "No",
          target: "d_no",
          label: "Keep the baseline"
        }
      ]
    },
    {
      id: "d_yes",
      phase: "decide",
      kind: "action",
      posts: [
        8
      ],
      label: [
        "Adopt it as the",
        "new baseline"
      ],
      title: "Adopt the change as your new baseline",
      what: "From now on, every new idea gets compared with this version.",
      pb: {
        text: "Tuning is a series of small improvements to your best configuration so far.",
        anchor: "the-incremental-tuning-strategy"
      },
      links: [
        {
          post: 8,
          hash: "adopt",
          label: "Deciding whether the gain is worth it"
        }
      ],
      next: [
        {
          target: "d_more"
        }
      ]
    },
    {
      id: "d_no",
      phase: "decide",
      kind: "action",
      posts: [1, 8],
      label: [
        "Keep the baseline,",
        "write down why"
      ],
      title: "Keep the baseline and write down what you learned",
      what: "A round that ends here was still useful if you now know which settings matter and which ranges work, as long as you wrote it down.",
      pb: {
        text: "Most of what you do while exploring is meant to teach you about the problem, even if nothing gets adopted.",
        anchor: "exploration-vs-exploitation"
      },
      links: [
        {
          post: 8,
          hash: "adopt",
          label: "Deciding whether the gain is worth it"
        },
        {
          post: 1,
          hash: "incremental",
          label: "Why not change everything at once?"
        }
      ],
      next: [
        {
          target: "d_more"
        }
      ]
    },
    {
      id: "d_more",
      phase: "decide",
      kind: "decision",
      posts: [
        9
      ],
      label: [
        "Do you have",
        "more questions?"
      ],
      title: "Do you have more questions to ask?",
      what: "If something about the model or its settings is still unclear, go around again with a new question. If you mostly want the best final score, it is time to finish.",
      pb: {
        text: "At some point, the goal changes from learning about the problem to finding the one best configuration.",
        anchor: "after-exploration-concludes"
      },
      links: [
        {
          post: 9,
          hash: "bayesian-optimization",
          label: "Using Bayesian optimization for the final study"
        }
      ],
      next: [
        {
          answer: "Yes",
          target: "p_goal",
          label: "Start the next round"
        },
        {
          answer: "No",
          target: "p_bo",
          label: "Finish up"
        }
      ]
    },
    {
      id: "p_bo",
      phase: "finish",
      kind: "action",
      posts: [5, 9],
      label: [
        "Tune with Bayesian",
        "optimization"
      ],
      title: "Tune with Bayesian optimization",
      what: "Once you know which settings matter and roughly where the good values are, an adaptive method can find the best final configuration more efficiently than quasi-random search.",
      pb: {
        text: "Once you're done exploring, Bayesian optimization is a sensible choice.",
        anchor: "after-exploration-concludes"
      },
      links: [
        {
          post: 5,
          hash: "why-not-bo",
          label: "Why wait with Bayesian optimization"
        },
        {
          post: 9,
          hash: "bayesian-optimization",
          label: "Using Bayesian optimization for the final study"
        }
      ],
      next: [
        {
          target: "h_extend"
        }
      ],
      entry: "finish"
    },
    {
      id: "h_extend",
      phase: "finish",
      kind: "action",
      posts: [4, 9],
      label: [
        "Train the best few",
        "for longer"
      ],
      title: "Train the best few configurations for longer",
      what: "If compute kept your earlier runs short, now is the time to use the longer schedule on the one or two configurations you trust most.",
      pb: {
        text: "Save the longest runs for the end, when only a few configurations are left.",
        anchor: "deciding-how-long-to-train-when-training-is-compute-bound"
      },
      links: [
        {
          post: 4,
          hash: "schedules",
          label: "Learning-rate schedules"
        },
        {
          post: 9,
          hash: "extend",
          label: "Extending the schedule"
        }
      ],
      next: [
        {
          target: "h_test",
          label: "Evaluate once"
        }
      ]
    },
    {
      id: "h_test",
      phase: "finish",
      kind: "action",
      posts: [
        9
      ],
      label: [
        "Check the test set,",
        "once"
      ],
      title: "Evaluate on the test set once",
      what: "Do this only after every choice has been made. If you go back and change something because of the test score, it stops being a fair estimate.",
      pb: {
        text: "The end of the project is a good time to check the test set, and you could also train on the validation set then.",
        anchor: "after-exploration-concludes"
      },
      links: [
        {
          post: 9,
          hash: "test-set",
          label: "Checking the test set once"
        }
      ],
      next: []
    }
  ];

  /* Centre of each box, in viewBox units. */
  var POS = {
    d_baseline: [98, 84],
    s_arch: [298, 84],
    s_batch: [98, 166],
    s_pipe: [298, 166],
    d_bottle: [98, 248],
    d_wait: [298, 248],
    s_ready: [98, 330],
    s_sync: [298, 330],
    d_compute: [98, 412],
    h_bound: [298, 412],
    h_notbound: [98, 486],
    p_goal: [530, 172],
    p_roles: [530, 84],
    p_space: [772, 84],
    p_qrand: [772, 172],
    r_curves: [772, 384],
    r_space: [772, 478],
    d_dense: [772, 572],
    r_iso: [772, 680],
    d_symptom: [990, 384],
    r_instab: [1206, 314],
    f_overfit: [1206, 384],
    f_steps: [1206, 454],
    f_range: [1206, 540],
    f_more: [1206, 614],
    d_adopt: [530, 590],
    d_worth: [530, 500],
    d_yes: [530, 412],
    d_more: [530, 326],
    d_no: [530, 680],
    p_bo: [298, 622],
    h_extend: [98, 622],
    h_test: [98, 690]
  };

  /* [from, to, points, label, label x, label y, class] */
  var EDGES = [
    ['d_baseline', 's_arch', [[176, 84], [220, 84]], 'No', 198, 84, ''],
    ['d_baseline', 's_batch', [[86, 108], [86, 143]], 'Yes', 86, 125, ''],
    ['s_arch', 's_batch', [[298, 107], [298, 125], [116, 125], [116, 143]], '', 0, 0, ''],
    ['s_batch', 'd_bottle', [[98, 189], [98, 224]], '', 0, 0, ''],
    ['d_bottle', 'd_wait', [[176, 248], [220, 248]], 'No', 198, 248, ''],
    ['d_bottle', 's_ready', [[98, 272], [98, 307]], 'Yes', 98, 289, ''],
    ['d_wait', 's_pipe', [[298, 224], [298, 189]], 'Yes', 298, 206, ''],
    ['d_wait', 's_sync', [[298, 272], [298, 307]], 'No', 298, 289, ''],
    ['s_pipe', 's_batch', [[220, 166], [176, 166]], '', 0, 0, 'is-return'],
    ['s_sync', 's_batch', [[376, 330], [385, 330], [385, 125], [116, 125], [116, 143]], '', 0, 0, 'is-return'],
    ['s_sync', 's_ready', [[220, 330], [176, 330]], '', 0, 0, ''],
    ['s_ready', 'd_compute', [[98, 353], [98, 388]], '', 0, 0, ''],
    ['d_compute', 'h_bound', [[176, 412], [220, 412]], 'Yes', 198, 412, ''],
    ['d_compute', 'h_notbound', [[98, 436], [98, 463]], 'No', 98, 449, ''],
    ['h_notbound', 'p_goal', [[176, 486], [414, 486], [414, 172], [452, 172]], '', 0, 0, 'is-bridge'],
    ['h_bound', 'p_goal', [[298, 435], [298, 486], [414, 486], [414, 172], [452, 172]], '', 0, 0, 'is-bridge'],
    ['p_goal', 'p_roles', [[530, 149], [530, 107]], '', 0, 0, 'is-loop'],
    ['p_roles', 'p_space', [[608, 84], [694, 84]], '', 0, 0, 'is-loop'],
    ['p_space', 'p_qrand', [[772, 107], [772, 149]], '', 0, 0, 'is-loop'],
    ['p_qrand', 'r_curves', [[772, 195], [772, 360]], '', 0, 0, 'is-loop'],
    ['r_curves', 'r_space', [[772, 408], [772, 454]], 'Yes', 772, 430, 'is-loop'],
    ['r_space', 'd_dense', [[772, 502], [772, 548]], 'Yes', 772, 524, 'is-loop'],
    ['d_dense', 'r_iso', [[772, 596], [772, 657]], 'Yes', 772, 624, 'is-loop'],
    ['r_curves', 'd_symptom', [[850, 384], [912, 384]], 'No', 886, 384, ''],
    ['d_symptom', 'r_instab', [[990, 360], [990, 314], [1128, 314]], 'Spikes', 1062, 314, ''],
    ['d_symptom', 'f_overfit', [[1068, 384], [1128, 384]], 'Overfit', 1098, 384, ''],
    ['d_symptom', 'f_steps', [[990, 408], [990, 454], [1128, 454]], 'Still falling', 1062, 454, ''],
    ['r_space', 'f_range', [[850, 478], [886, 478], [886, 540], [1128, 540]], 'No', 1000, 540, ''],
    ['d_dense', 'f_more', [[850, 572], [886, 572], [886, 614], [1128, 614]], 'No', 1000, 614, ''],
    ['r_instab', 'p_qrand', [[1284, 314], [1314, 314], [1314, 172], [850, 172]], '', 1080, 172, 'is-return'],
    ['f_overfit', 'p_qrand', [[1284, 384], [1314, 384], [1314, 172], [850, 172]], '', 1080, 172, 'is-return'],
    ['f_steps', 'p_qrand', [[1284, 454], [1314, 454], [1314, 172], [850, 172]], '', 1080, 172, 'is-return'],
    ['f_range', 'p_qrand', [[1284, 540], [1314, 540], [1314, 172], [850, 172]], '', 1080, 172, 'is-return'],
    ['f_more', 'p_qrand', [[1284, 614], [1314, 614], [1314, 172], [850, 172]], 'Rerun the study', 1080, 172, 'is-return'],
    ['r_iso', 'd_adopt', [[694, 680], [651, 680], [651, 590], [608, 590]], '', 0, 0, 'is-loop'],
    ['d_adopt', 'd_worth', [[530, 566], [530, 524]], 'Yes', 530, 545, 'is-loop'],
    ['d_worth', 'd_yes', [[530, 476], [530, 435]], 'Yes', 530, 456, 'is-loop'],
    ['d_yes', 'd_more', [[530, 389], [530, 350]], '', 0, 0, 'is-loop'],
    ['d_more', 'p_goal', [[530, 302], [530, 195]], 'Yes: next round', 530, 246, 'is-loop'],
    ['d_adopt', 'd_no', [[530, 614], [530, 657]], 'No', 530, 635, ''],
    ['d_worth', 'd_no', [[452, 500], [443, 500], [443, 672], [452, 672]], 'No', 443, 560, ''],
    ['d_no', 'd_more', [[452, 690], [426, 690], [426, 334], [452, 334]], '', 0, 0, ''],
    ['d_more', 'p_bo', [[452, 318], [404, 318], [404, 622], [376, 622]], 'No', 404, 540, 'is-bridge'],
    ['p_bo', 'h_extend', [[220, 622], [176, 622]], '', 0, 0, ''],
    ['h_extend', 'h_test', [[98, 645], [98, 667]], '', 0, 0, '']
  ].map(function (e) {
    return { from: e[0], to: e[1], points: e[2], label: e[3], lx: e[4], ly: e[5], cls: e[6] };
  });

  global.BLOG_FLOWMAP = Blog.flowmapData = {
    sourceBaseUrl: 'https://github.com/google-research/tuning_playbook#',
    sourceLinkLabel: 'Read the Playbook’s section ↗',
    vbW: 1330, vbH: 738, nw: 156, nh: 46, dw: 156, dh: 48, tip: 13,
    territories: TERRITORIES, entries: ENTRIES, limits: LIMITS, steps: STEPS, pos: POS, edges: EDGES
  };
})(typeof window !== 'undefined' ? window : globalThis);
