/* Post configuration for Thinking out loud.
 * Sets window.BLOG_CONFIG for /assets/blog/js/article.js.
 */
(function (global) {
  'use strict';
  var Blog = global.Blog = global.TP = global.Blog || global.TP || {};
  var cfg = global.BLOG_CONFIG = {
    id: "thinking-out-loud",
    standalone: true,
    title: "Thinking out loud",
    shortTitle: "Thinking out loud",
    author: "Josh Speagle",
    ownerName: "Josh Speagle",
    homeUrl: "https://joshspeagle.com",
    writingUrl: "https://joshspeagle.com/writing.html",
    writingLabel: "Writing",
    pages: []
  };
  Blog.pages = cfg.pages;
})(typeof window !== 'undefined' ? window : globalThis);
