/* Process flowchart data for Notes on the Deep Learning Tuning Playbook.
 * Scikit-learn-inspired 2x2 territory topology with multiple entry points,
 * explicit YES/NO forks, path walking, and full 9-part coverage.
 * Consumed by /assets/blog/js/flowmap.js.
 */
(function (global) {
  'use strict';
  var Blog = global.Blog = global.TP = global.Blog || global.TP || {};
  var PB = 'https://github.com/google-research/tuning_playbook#';

  var TERRITORIES = [
    { id: 'setup',   n: 1, name: 'Setup & Pipeline',             tone: 'model',  posts: 'Parts 2, 3, 9', x: 16,  y: 20,  w: 544, h: 272 },
    { id: 'horizon', n: 2, name: 'Horizon & Compute',            tone: 'fourth', posts: 'Part 7',        x: 600, y: 20,  w: 544, h: 272 },
    { id: 'round',   n: 3, name: 'Designing a Round',            tone: 'third',  posts: 'Parts 1, 4, 6, 7', x: 16,  y: 344, w: 544, h: 312 },
    { id: 'read',    n: 4, name: 'Reading, Debugging & Adopting', tone: 'data',   posts: 'Parts 5, 6, 8', x: 600, y: 344, w: 544, h: 312 }
  ];

  var ENTRIES = [
    { id: 'setup',   label: 'Starting a new project',   step: 'd_baseline', desc: 'Pick a baseline, sweep batch sizes, and verify the pipeline' },
    { id: 'horizon', label: 'How long to train',        step: 'd_compute',  desc: 'Branch on fixed vs. compute-bound step budgets and schedules' },
    { id: 'round',   label: 'Plan a tuning round',      step: 'd_phase',    desc: 'Design an exploration study or final Bayesian search' },
    { id: 'debug',   label: 'Read or debug a study',    step: 'r_curves',   desc: 'Inspect curves, instabilities, boundaries, and adoption' }
  ];

  var STEPS = [
    /* ---------- Territory 1: Setup & Pipeline ---------- */
    {
      id: 'd_baseline', phase: 'setup', kind: 'decision', posts: [2], entry: 'setup',
      label: ['Working', 'baseline yet?'],
      title: 'Do you already have a working baseline?',
      what: 'If you are starting from scratch, build a simple, fast configuration that trains cleanly and beats chance before tuning anything. If a solid baseline is already running, jump straight to verifying batch size and throughput.',
      pb: { text: 'The Playbook assumes a formulated problem, a working pipeline, and a simple starting point before tuning begins.', anchor: 'guide-for-starting-a-new-project' },
      links: [
        { post: 2, hash: 'assumptions', label: 'Decisions made once' },
        { post: 2, hash: 'initial', label: 'A simple first configuration' }
      ],
      next: [
        { answer: 'No', target: 's_arch', label: 'Build a simple baseline' },
        { answer: 'Yes', target: 's_batch', label: 'Check batch size & throughput' }
      ]
    },
    {
      id: 's_arch', phase: 'setup', kind: 'action', posts: [2],
      label: ['Proven model &', 'popular optimizer'],
      title: 'Start from a proven architecture and popular optimizer',
      what: 'Reuse a well-tested model family and standard optimizer (such as SGD with momentum or Adam) on a small, constant-learning-rate configuration. Custom architectures add confounding unknowns early on and are easier to evaluate once your tuning loop works.',
      pb: { text: 'The Playbook recommends reusing an established architecture and popular optimizer, keeping the initial setup simple.', anchor: 'choosing-the-model-architecture' },
      links: [
        { post: 2, hash: 'architecture', label: 'Start from an architecture that already works' },
        { post: 2, hash: 'bitter-lesson', label: 'Reuse, adapt or build?' },
        { post: 2, hash: 'optimizer', label: 'Choosing an optimizer' }
      ],
      next: [{ target: 's_batch' }]
    },
    {
      id: 's_batch', phase: 'setup', kind: 'action', posts: [3],
      label: ['Sweep batch sizes', '(powers of 2)'],
      title: 'Sweep powers-of-two batch sizes for throughput',
      what: 'Run a few steps at doubling batch sizes until memory runs out and measure examples per second at each size. With learning rates and regularization re-tuned, batch size governs training speed rather than final accuracy.',
      pb: { text: 'The Playbook recommends picking batch size for training speed, never as a direct tuning knob for validation accuracy.', anchor: 'choosing-the-batch-size' },
      links: [
        { post: 3, hash: 'feasible', label: 'Time per step on real hardware' },
        { post: 3, hash: 'training-time', label: 'Wall-clock time is the product of the two' }
      ],
      next: [{ target: 'd_bottle' }]
    },
    {
      id: 'd_bottle', phase: 'setup', kind: 'decision', posts: [3, 9],
      label: ['Throughput', 'doubles?'],
      title: 'Does throughput double up to hardware saturation?',
      what: 'As batch size doubles below accelerator saturation, examples per second should roughly double too. If throughput flattens early, your accelerator is waiting on data loading, evaluation, or multi-host synchronization.',
      pb: { text: 'The Playbook flags sub-linear throughput scaling as a sign of an input pipeline or synchronization bottleneck.', anchor: 'determining-the-feasible-batch-sizes-and-estimating-training-throughput' },
      links: [
        { post: 3, hash: 'feasible', label: 'Time per step on real hardware' },
        { post: 9, hash: 'pipeline', label: 'Where does the accelerator wait?' }
      ],
      next: [
        { answer: 'No', target: 's_pipe', label: 'Diagnose pipeline or sync bottleneck' },
        { answer: 'Yes', target: 's_ready', label: 'Lock batch size & logging' }
      ]
    },
    {
      id: 's_pipe', phase: 'setup', kind: 'action', posts: [9],
      label: ['Fix pipeline, eval', 'or sync bottleneck'],
      title: 'Fix input pipeline, evaluation, or multi-host bottlenecks',
      what: 'Profile data loading, check multi-host worker synchronization, and run short smoke tests before launching full studies. Fixing these early prevents wasted compute and broken comparisons across rounds.',
      pb: { text: 'The Playbook covers input profiling, multi-host sharding, and preflight checks in its pipeline guidance.', anchor: 'optimizing-the-input-pipeline' },
      links: [
        { post: 9, hash: 'preflight', label: 'Smoke tests before the first sweep' },
        { post: 9, hash: 'pipeline', label: 'Where does the accelerator wait?' },
        { post: 9, hash: 'multihost', label: 'Multi-host pipelines' }
      ],
      next: [{ target: 's_batch', label: 'Re-measure throughput' }]
    },
    {
      id: 's_ready', phase: 'setup', kind: 'action', posts: [3, 9],
      label: ['Lock batch size,', 'eval & tracking'],
      title: 'Lock batch size, periodic evaluation, and run tracking',
      what: 'Fix the fastest feasible batch size up to the noise-scale plateau (and remember to re-tune optimizer hyperparameters if you change batch size later). Set up periodic evaluation, a best-checkpoint buffer, and systematic run logging.',
      pb: { text: 'The Playbook stresses re-tuning if batch size changes and tracking every study with saved checkpoints.', anchor: 'changing-the-batch-size-requires-re-tuning-most-hyperparameters' },
      links: [
        { post: 3, hash: 'controls', label: 'What the batch size controls' },
        { post: 3, hash: 'retuning', label: 'Changing the batch size means retuning' },
        { post: 9, hash: 'evaluation', label: 'Evaluating during training' },
        { post: 9, hash: 'checkpoints', label: 'Checkpoints and retrospective selection' },
        { post: 9, hash: 'tracking', label: 'Experiment tracking' }
      ],
      next: [{ target: 'd_compute', label: 'Set training horizon' }]
    },

    /* ---------- Territory 2: Horizon & Compute ---------- */
    {
      id: 'd_compute', phase: 'horizon', kind: 'decision', posts: [7], entry: 'horizon',
      label: ['Are you', 'compute-bound?'],
      title: 'Is training compute-bound or limited by convergence?',
      what: 'This is the main fork for how long to train. If you can afford to run until validation loss stops improving, you are not compute-bound. If larger budgets keep lowering loss and compute caps your run length, you are compute-bound.',
      pb: { text: 'The Playbook separates training-horizon strategy cleanly into non-compute-bound and compute-bound regimes.', anchor: 'determining-the-number-of-steps-for-each-training-run' },
      links: [
        { post: 7, hash: 'regimes', label: 'Two kinds of workload' }
      ],
      next: [
        { answer: 'No', target: 'h_notbound', label: 'Not compute-bound' },
        { answer: 'Yes', target: 'h_bound', label: 'Compute-bound' }
      ]
    },
    {
      id: 'h_notbound', phase: 'horizon', kind: 'action', posts: [7],
      label: ['Fixed step budget', '& checkpoint check'],
      title: 'Fix a generous step budget and watch where best checkpoints land',
      what: 'Run a quick learning-rate sweep with enough steps to reach the plateau, then trim or match the budget based on where the best checkpoints occur. Give every trial in a study the same step budget so comparisons stay fair.',
      pb: { text: 'When not compute-bound, tune over generous fixed steps and tighten based on best-checkpoint timing.', anchor: 'deciding-how-long-to-train-when-training-is-not-compute-bound' },
      links: [
        { post: 7, hash: 'not-bound', label: 'Why every trial in a study gets the same budget' },
        { post: 7, hash: 'sweep', label: 'A first value from a learning-rate sweep' },
        { post: 7, hash: 'refine', label: 'Reading where the best checkpoints fall' }
      ],
      next: [{ target: 'd_phase', label: 'Plan a tuning round' }]
    },
    {
      id: 'h_bound', phase: 'horizon', kind: 'action', posts: [7],
      label: ['Tune in short,', 'cheap rounds first'],
      title: 'Explore in shorter rounds, then scale up the schedule',
      what: 'Avoid spending your full compute budget on early explorations. Tune hyperparameters in short, affordable rounds first, keeping the learning-rate decay shape matched to each round, and reserve the longest horizon for final runs.',
      pb: { text: 'When compute-bound, tune over shorter rounds to build insight before committing to expensive final runs.', anchor: 'deciding-how-long-to-train-when-training-is-compute-bound' },
      links: [
        { post: 7, hash: 'bound', label: 'Tuning in rounds when training is compute-bound' },
        { post: 7, hash: 'schedules', label: 'Learning-rate schedules' }
      ],
      next: [{ target: 'd_phase', label: 'Plan a tuning round' }]
    },

    /* ---------- Territory 3: Designing a Round ---------- */
    {
      id: 'd_phase', phase: 'round', kind: 'decision', posts: [1, 4, 6], entry: 'round',
      label: ['Exploring, or', 'final tuning?'],
      title: 'Are you still exploring the space or ready for final tuning?',
      what: 'Most rounds are exploration: you want to learn which hyperparameters matter, which interact, and over what ranges. Switch to exploitation only once you understand the search space and want the single best final score.',
      pb: { text: 'The Playbook advises spending most of a project on exploration and reserving Bayesian optimization for final exploitation.', anchor: 'exploration-vs-exploitation' },
      links: [
        { post: 1, hash: 'incremental', label: 'One question per round' },
        { post: 4, hash: 'why-not-bo', label: 'Why not Bayesian optimization?' },
        { post: 6, hash: 'after', label: 'After exploration concludes' }
      ],
      next: [
        { answer: 'Exploring', target: 'p_roles', label: 'Design an exploration round' },
        { answer: 'Final', target: 'p_bo', label: 'Switch to final exploitation' }
      ]
    },
    {
      id: 'p_roles', phase: 'round', kind: 'action', posts: [1],
      label: ['One goal & HP roles', '(sci / nuis / fixed)'],
      title: 'Pick one narrow goal and assign hyperparameter roles',
      what: 'Ask one focused question per round. Label the settings you want to compare as scientific, settings that must be re-tuned for fairness (like learning rate) as nuisance, and everything else as fixed.',
      pb: { text: 'The Playbook divides hyperparameters into scientific, nuisance, and fixed roles tailored to each round’s goal.', anchor: 'identifying-scientific-nuisance-and-fixed-hyperparameters' },
      links: [
        { post: 1, hash: 'incremental', label: 'One question per round' },
        { post: 1, hash: 'roles', label: 'Making a comparison fair' }
      ],
      next: [{ target: 'p_space' }]
    },
    {
      id: 'p_space', phase: 'round', kind: 'action', posts: [1, 4],
      label: ['Set ranges &', 'trial budget'],
      title: 'Choose search-space ranges and split the trial budget',
      what: 'Balance three competing needs under a fixed trial budget: how many scientific candidates you test, how wide you set nuisance ranges (usually on a log scale for learning rates), and how densely you sample them.',
      pb: { text: 'The Playbook calls this balancing informative experiments against affordable trial counts.', anchor: 'striking-a-balance-between-informative-and-affordable-experiments' },
      links: [
        { post: 1, hash: 'budget', label: 'Spending a fixed budget of trials' },
        { post: 4, hash: 'trials', label: 'How many trials are enough?' }
      ],
      next: [{ target: 'p_qrand' }]
    },
    {
      id: 'p_qrand', phase: 'round', kind: 'action', posts: [1, 4],
      label: ['Quasi-random search', '(best checkpoint)'],
      title: 'Run quasi-random search and score each trial by its best checkpoint',
      what: 'Use non-adaptive quasi-random sampling (such as scrambled Sobol sequences) so trials cover the space evenly without grid aliasing, and evaluate each run by its best saved validation checkpoint rather than its last step.',
      pb: { text: 'The Playbook pairs quasi-random exploration with retrospective optimal checkpoint selection.', anchor: 'why-use-quasi-random-search-instead-of-more-sophisticated-black-box-optimization-algorithms-during-the-exploration-phase-of-tuning' },
      links: [
        { post: 4, hash: 'quasi-random', label: 'What a grid tests' },
        { post: 1, hash: 'trial-result', label: 'Scoring one training run' },
        { post: 1, hash: 'studies', label: 'Reading a set of runs' }
      ],
      next: [{ target: 'r_curves', label: 'Inspect the completed study' }]
    },
    {
      id: 'p_bo', phase: 'round', kind: 'action', posts: [4, 6],
      label: ['Bayesian opt. on', 'refined space'],
      title: 'Run Bayesian optimization on the refined search space',
      what: 'Once exploration has narrowed down which hyperparameters matter and bounded their good regions, hand the refined space to an adaptive Bayesian optimizer to squeeze out the best final configuration.',
      pb: { text: 'The Playbook recommends Bayesian optimization tools once exploration concludes.', anchor: 'after-exploration-concludes' },
      links: [
        { post: 4, hash: 'why-not-bo', label: 'Why not Bayesian optimization?' },
        { post: 6, hash: 'after', label: 'After exploration concludes' }
      ],
      next: [{ target: 'h_extend' }]
    },
    {
      id: 'h_extend', phase: 'round', kind: 'action', posts: [7],
      label: ['Extend schedule,', 'long runs & test'],
      title: 'Extend the schedule for final long runs and evaluate on test',
      what: 'Scale up the step budget and adjust the learning-rate decay or cooldown schedule for your final production run. Only after locking the configuration do you evaluate once on the held-out test set.',
      pb: { text: 'The Playbook covers extending compute-bound schedules and evaluating the final model cleanly.', anchor: 'deciding-how-long-to-train-when-training-is-compute-bound' },
      links: [
        { post: 7, hash: 'schedules', label: 'Learning-rate schedules' },
        { post: 7, hash: 'extend', label: 'Extending the schedule for Round 2' }
      ],
      next: []
    },

    /* ---------- Territory 4: Reading, Debugging & Adopting ---------- */
    {
      id: 'r_curves', phase: 'read', kind: 'decision', posts: [5, 8], entry: 'debug',
      label: ['Training curves', 'healthy?'],
      title: 'Do the training and validation curves look healthy?',
      what: 'Before picking a winner, inspect the curves of your best trials. Spikes, diverging losses, dead runs, or a high fraction of failed trials point to numerical instability that masks the true optimum.',
      pb: { text: 'The Playbook asks you to examine training curves for optimization issues before trusting any study result.', anchor: 'examining-the-training-curves' },
      links: [
        { post: 5, hash: 'curves', label: 'What do the training curves show?' },
        { post: 8, hash: 'diagnosis', label: 'Identifying an unstable workload' }
      ],
      next: [
        { answer: 'Yes', target: 'r_space', label: 'Check search-space coverage' },
        { answer: 'No', target: 'r_instab', label: 'Debug instability first' }
      ]
    },
    {
      id: 'r_instab', phase: 'read', kind: 'action', posts: [8],
      label: ['Fix instability', '(warmup, clipping)'],
      title: 'Fix training instabilities before comparing candidates',
      what: 'Instability matters when it blocks you from using a large enough learning rate. Try learning-rate warmup for early spikes, gradient clipping for mid-run spikes, or modern normalization/precision stabilizers, then re-run the study.',
      pb: { text: 'The Playbook treats warmup and gradient clipping as primary tools for stabilizing larger learning rates.', anchor: 'how-can-optimization-failures-be-debugged-and-mitigated' },
      links: [
        { post: 8, hash: 'what', label: 'When an instability matters' },
        { post: 8, hash: 'warmup', label: 'Learning-rate warmup' },
        { post: 8, hash: 'clipping', label: 'Gradient clipping' },
        { post: 8, hash: 'modern-stabilizers', label: 'Stabilizing large transformers and low precision' }
      ],
      next: [{ target: 'p_qrand', label: 'Re-run the study' }]
    },
    {
      id: 'r_space', phase: 'read', kind: 'decision', posts: [5],
      label: ['Away from edges', '& dense enough?'],
      title: 'Is the best trial away from boundaries and densely sampled?',
      what: 'Plot validation error against each searched hyperparameter. If top trials hug a search boundary or live in a sparsely sampled pocket, the true optimum probably lies outside or between your samples.',
      pb: { text: 'The Playbook warns against trusting a study whose best points sit on a boundary or lack surrounding density.', anchor: 'identifying-bad-search-space-boundaries' },
      links: [
        { post: 5, hash: 'boundaries', label: 'Is the search space large enough?' },
        { post: 5, hash: 'density', label: 'Have enough points been sampled?' }
      ],
      next: [
        { answer: 'Yes', target: 'r_iso', label: 'Compare via isolation plots' },
        { answer: 'No', target: 'p_space', label: 'Widen or resample the space' }
      ]
    },
    {
      id: 'r_iso', phase: 'read', kind: 'action', posts: [5],
      label: ['Compare with', 'isolation plots'],
      title: 'Compare scientific candidates with isolation plots',
      what: 'An isolation plot projects away the nuisance hyperparameters by showing the best score achieved for each value of the scientific parameter. That lets you compare candidates after each one gets its own fair learning rate.',
      pb: { text: 'The Playbook uses isolation plots to decide whether a scientific change actually improved performance.', anchor: 'detecting-whether-a-change-is-useful-with-isolation-plots' },
      links: [
        { post: 5, hash: 'isolation', label: 'Did the change help? Reading an isolation plot' },
        { post: 5, hash: 'baseline', label: 'Comparing against a baseline' }
      ],
      next: [{ target: 'd_adopt', label: 'Decide on adoption' }]
    },
    {
      id: 'd_adopt', phase: 'read', kind: 'decision', posts: [6],
      label: ['Gain real & worth', 'the complexity?'],
      title: 'Does the gain hold across retrains and justify its complexity?',
      what: 'A single winning trial can just be a lucky random seed. Re-run the best candidate and baseline across multiple seeds to measure retrain variance, and only adopt the change if the real gain outweighs any code or maintenance cost.',
      pb: { text: 'The Playbook requires strong evidence above run-to-run noise before adopting complexity into the baseline.', anchor: 'determining-whether-to-adopt-a-training-pipeline-change-or-hyperparameter-configuration' },
      links: [
        { post: 6, hash: 'variance', label: 'Where the noise comes from' },
        { post: 6, hash: 'reruns', label: 'Rerunning the best trial' },
        { post: 6, hash: 'adopt', label: 'Making the call' }
      ],
      next: [
        { answer: 'Yes', target: 'd_yes', label: 'Adopt as new baseline' },
        { answer: 'No', target: 'd_no', label: 'Keep current baseline' }
      ]
    },
    {
      id: 'd_yes', phase: 'read', kind: 'action', posts: [6],
      label: ['Launch as', 'new baseline'],
      title: 'Adopt the change as your new baseline',
      what: 'Update your default configuration so every future round tests against this stronger, verified baseline. The Playbook calls each baseline update a launch.',
      pb: { text: 'Each verified improvement becomes the new baseline for subsequent rounds.', anchor: 'the-incremental-tuning-strategy' },
      links: [{ post: 6, hash: 'adopt', label: 'Making the call' }],
      next: [{ target: 'd_more' }]
    },
    {
      id: 'd_no', phase: 'read', kind: 'action', posts: [6],
      label: ['Keep baseline', '& log insight'],
      title: 'Keep the current baseline and record what you learned',
      what: 'Rejecting an unconvincing change protects your codebase from clutter. Even a negative round is useful when you log which hyperparameters mattered and where the sensitive ranges sit.',
      pb: { text: 'Most exploration rounds pay off in insight even when the candidate change is not launched.', anchor: 'exploration-vs-exploitation' },
      links: [
        { post: 6, hash: 'adopt', label: 'Making the call' },
        { post: 1, hash: 'incremental', label: 'One question per round' }
      ],
      next: [{ target: 'd_more' }]
    },
    {
      id: 'd_more', phase: 'read', kind: 'decision', posts: [6],
      label: ['More questions', 'to explore?'],
      title: 'Are there still scientific questions to explore?',
      what: 'If another isolated hypothesis or hyperparameter group needs clarity, start the next exploration round. Once the main levers and ranges are mapped out, transition to final Bayesian exploitation.',
      pb: { text: 'The Playbook loops through exploration rounds until diminishing returns point to final exploitation.', anchor: 'after-exploration-concludes' },
      links: [{ post: 6, hash: 'after', label: 'After exploration concludes' }],
      next: [
        { answer: 'Yes', target: 'p_roles', label: 'Start the next round' },
        { answer: 'No', target: 'p_bo', label: 'Move to final tuning' }
      ]
    }
  ];

  /* ---------- geometry of the 2x2 Scikit-learn-style territory view ---------- */
  var VBW = 1160, VBH = 676;
  var NW = 144, NH = 46, DW = 144, DH = 48, TIP = 13;

  var POS = {
    /* Q1: Setup & Pipeline */
    d_baseline: [104, 126],
    s_arch:     [288, 126],
    s_batch:    [472, 126],
    s_pipe:     [104, 244],
    d_bottle:   [288, 244],
    s_ready:    [472, 244],
    /* Q2: Horizon & Compute */
    d_compute:  [714, 126],
    h_notbound: [966, 126],
    h_bound:    [966, 244],
    /* Q3: Designing a Round */
    d_phase:    [96, 424],
    p_roles:    [296, 424],
    p_space:    [478, 424],
    p_bo:       [96, 514],
    p_qrand:    [478, 514],
    h_extend:   [96, 602],
    /* Q4: Reading, Debugging & Adopting */
    r_curves:   [688, 424],
    r_space:    [872, 424],
    r_iso:      [1056, 424],
    r_instab:   [688, 514],
    d_adopt:    [872, 514],
    d_yes:      [1056, 514],
    d_more:     [688, 602],
    d_no:       [872, 602]
  };

  function buildEdges() {
    var E = [];
    function e(from, to, points, label, lx, ly, cls) {
      E.push({ from: from, to: to, points: points, label: label || '', lx: lx || 0, ly: ly || 0, cls: cls || '' });
    }
    /* Q1 internal */
    e('d_baseline', 's_arch', [[176, 126], [216, 126]], 'No', 196, 126);
    e('d_baseline', 's_batch', [[104, 102], [104, 76], [472, 76], [472, 103]], 'Yes', 288, 76);
    e('s_arch', 's_batch', [[360, 126], [400, 126]]);
    e('s_batch', 'd_bottle', [[488, 149], [488, 196], [288, 196], [288, 220]]);
    e('d_bottle', 's_pipe', [[216, 244], [176, 244]], 'No', 196, 244);
    e('s_pipe', 's_batch', [[104, 221], [104, 182], [456, 182], [456, 149]], 'Re-test', 232, 182, 'is-return');
    e('d_bottle', 's_ready', [[360, 244], [400, 244]], 'Yes', 380, 244);

    /* Q1 -> Q2 bridge */
    e('s_ready', 'd_compute', [[544, 244], [580, 244], [580, 126], [642, 126]], '', 0, 0, 'is-bridge');

    /* Q2 internal */
    e('d_compute', 'h_notbound', [[786, 126], [894, 126]], 'No', 840, 126);
    e('d_compute', 'h_bound', [[714, 150], [714, 244], [894, 244]], 'Yes', 790, 244);

    /* Q2 -> Q3 bridge */
    e('h_notbound', 'd_phase', [[1038, 126], [1084, 126], [1084, 314], [96, 314], [96, 400]], '', 0, 0, 'is-bridge');
    e('h_bound', 'd_phase', [[966, 267], [966, 314], [96, 314], [96, 400]], '', 0, 0, 'is-bridge');

    /* Q3 internal */
    e('d_phase', 'p_roles', [[168, 424], [224, 424]], 'Explore', 196, 424);
    e('d_phase', 'p_bo', [[96, 448], [96, 491]], 'Final', 96, 469);
    e('p_roles', 'p_space', [[368, 424], [406, 424]]);
    e('p_space', 'p_qrand', [[478, 447], [478, 491]]);
    e('p_bo', 'h_extend', [[96, 537], [96, 579]]);

    /* Q3 -> Q4 bridge */
    e('p_qrand', 'r_curves', [[550, 504], [580, 504], [580, 424], [616, 424]], '', 0, 0, 'is-bridge');

    /* Q4 internal & return loops */
    e('r_curves', 'r_space', [[760, 424], [800, 424]], 'Yes', 780, 424);
    e('r_curves', 'r_instab', [[688, 448], [688, 491]], 'No', 688, 469);
    e('r_instab', 'p_qrand', [[616, 522], [550, 522]], 'Re-run', 583, 522, 'is-return');
    e('r_space', 'r_iso', [[944, 424], [984, 424]], 'Yes', 964, 424);
    e('r_space', 'p_space', [[872, 400], [872, 330], [478, 330], [478, 401]], 'No: widen', 680, 330, 'is-return');
    e('r_iso', 'd_adopt', [[1056, 447], [1056, 472], [872, 472], [872, 490]]);
    e('d_adopt', 'd_yes', [[944, 514], [984, 514]], 'Yes', 964, 514);
    e('d_adopt', 'd_no', [[872, 538], [872, 579]], 'No', 872, 558);
    e('d_yes', 'd_more', [[1056, 537], [1056, 642], [688, 642], [688, 626]]);
    e('d_no', 'd_more', [[800, 602], [760, 602]]);
    e('d_more', 'p_roles', [[616, 594], [296, 594], [296, 447]], 'Yes: next round', 456, 594, 'is-loop');
    e('d_more', 'p_bo', [[616, 612], [216, 612], [216, 514], [168, 514]], 'No: exploit', 392, 612, 'is-loop');
    return E;
  }

  global.BLOG_FLOWMAP = Blog.flowmapData = {
    sourceBaseUrl: PB,
    sourceLinkLabel: 'Read the Playbook’s section ↗',
    vbW: VBW,
    vbH: VBH,
    nw: NW,
    nh: NH,
    dw: DW,
    dh: DH,
    tip: TIP,
    territories: TERRITORIES,
    entries: ENTRIES,
    steps: STEPS,
    pos: POS,
    edges: buildEdges()
  };
})(typeof window !== 'undefined' ? window : globalThis);
