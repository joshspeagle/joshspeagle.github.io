/* Series configuration for Notes on the Deep Learning Tuning Playbook.
 * Sets window.BLOG_CONFIG for /assets/blog/js/article.js and maintains window.TP aliases.
 */
(function (global) {
  'use strict';
  var Blog = global.Blog = global.TP = global.Blog || global.TP || {};
  var cfg = global.BLOG_CONFIG = {
    id: "dl-tuning-playbook",
    title: "Notes on the Deep Learning Tuning Playbook",
    shortTitle: "DL Tuning Playbook",
    author: "Josh Speagle",
    ownerName: "Josh Speagle",
    homeUrl: "https://joshspeagle.com",
    writingUrl: "https://joshspeagle.com/writing.html",
    writingLabel: "Writing",
    pagesPrefix: "pages/",
    flowchartPage: "pages/flowchart.html",
    referencePage: "pages/reference.html",
    designSheetPage: "design-sheet.html",
    sourceUrl: "https://github.com/google-research/tuning_playbook",
    sourceCommit: "7554a51f5d3002ba90308d39701b586f5a9b962e",
    sourceAttribution: "Figure by Godbole, Dahl, Gilmer, Shallue, and Nado, from the Deep Learning Tuning Playbook (2023), CC BY 4.0. The image is unchanged and the caption is mine.",
    redrawnAttribution: "Redrawn from the figure by Godbole, Dahl, Gilmer, Shallue, and Nado in the Deep Learning Tuning Playbook (2023), CC BY 4.0. The values were read off the original image, so they are approximate.",
    sourceLicenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    sourceLinkLabel: "Playbook source ↗",
    pages: [
      {
        "num": 0,
        "file": "index.html",
        "slug": "index.html",
        "title": "Notes on the Deep Learning Tuning Playbook",
        "short": "Overview",
        "group": "Overview",
        "unnumbered": true
      },
      {
        "num": 1,
        "file": "pages/the-tuning-loop.html",
        "slug": "pages/the-tuning-loop.html",
        "title": "Tuning a network one question at a time",
        "short": "1. One question at a time",
        "group": "Start here"
      },
      {
        "num": 2,
        "file": "pages/starting-a-project.html",
        "slug": "pages/starting-a-project.html",
        "title": "Starting a new project",
        "short": "2. Starting a project",
        "group": "Before the loop"
      },
      {
        "num": 3,
        "file": "pages/batch-size.html",
        "slug": "pages/batch-size.html",
        "title": "Choosing the batch size",
        "short": "3. Batch size",
        "group": "Before the loop"
      },
      {
        "num": 4,
        "file": "pages/how-long-to-train.html",
        "slug": "pages/how-long-to-train.html",
        "title": "How long to train",
        "short": "4. How long to train",
        "group": "Before the loop"
      },
      {
        "num": 5,
        "file": "pages/designing-a-study.html",
        "slug": "pages/designing-a-study.html",
        "title": "Designing a tuning study",
        "short": "5. Designing a study",
        "group": "Around the loop"
      },
      {
        "num": 6,
        "file": "pages/reading-the-results.html",
        "slug": "pages/reading-the-results.html",
        "title": "Reading the results of a tuning study",
        "short": "6. Reading results",
        "group": "Around the loop"
      },
      {
        "num": 7,
        "file": "pages/training-instabilities.html",
        "slug": "pages/training-instabilities.html",
        "title": "Finding and fixing training instabilities",
        "short": "7. Instabilities",
        "group": "Around the loop"
      },
      {
        "num": 8,
        "file": "pages/adopting-a-change.html",
        "slug": "pages/adopting-a-change.html",
        "title": "Deciding whether to adopt a change",
        "short": "8. Adopting a change",
        "group": "Around the loop"
      },
      {
        "num": 9,
        "file": "pages/finishing-up.html",
        "slug": "pages/finishing-up.html",
        "title": "Finishing a project",
        "short": "9. Finishing up",
        "group": "After the loop"
      },
      {
        "num": "A",
        "file": "pages/optimizer-step.html",
        "slug": "pages/optimizer-step.html",
        "title": "What an optimizer step does",
        "short": "A. What an optimizer step does",
        "group": "Workshops",
        "unnumbered": true,
        "mark": "A"
      },
      {
        "num": "B",
        "file": "pages/pipeline-practice.html",
        "slug": "pages/pipeline-practice.html",
        "title": "Input pipelines, evaluation and checkpoints",
        "short": "B. Pipeline practice",
        "group": "Workshops",
        "unnumbered": true,
        "mark": "B"
      },
      {
        "file": "pages/reference.html",
        "slug": "pages/reference.html",
        "title": "Rules, glossary and notation",
        "short": "Reference",
        "group": "Reference",
        "unnumbered": true
      }
    ]
  };
  Blog.pages = cfg.pages;
  Blog.playbookUrl = cfg.sourceUrl;
  Blog.playbookCommit = cfg.sourceCommit;
})(typeof window !== 'undefined' ? window : globalThis);
