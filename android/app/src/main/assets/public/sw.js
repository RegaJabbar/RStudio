/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-7e5eb42b'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "pwa-maskable-512x512.png",
    "revision": "f1196172bc0358cc09f7a4602feb4f86"
  }, {
    "url": "pwa-512x512.png",
    "revision": "ebf68dd309661db33573edd703f21166"
  }, {
    "url": "pwa-192x192.png",
    "revision": "a7ce36d8a37ce2a05f6343f231cc53eb"
  }, {
    "url": "index.html",
    "revision": "5e53b825f303ffd5411b8f44013b76dd"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "4d5f5712762a383ab965a924b075fba5"
  }, {
    "url": "assets/workbox-window.prod.es5-Bd17z0YL.js",
    "revision": null
  }, {
    "url": "assets/index-BE3TLgeg.css",
    "revision": null
  }, {
    "url": "assets/index-B30hejdu.js",
    "revision": null
  }, {
    "url": "assets/aistudio/rstudio_icon_ffa1204c.jpeg",
    "revision": null
  }, {
    "url": "assets/aistudio/rstudio_icon.png",
    "revision": null
  }, {
    "url": "assets/aistudio/Gemini_Generated_Image_tpg23jtpg23jtpg2_c29358b7.jpeg",
    "revision": null
  }, {
    "url": "pwa-192x192.png",
    "revision": "a7ce36d8a37ce2a05f6343f231cc53eb"
  }, {
    "url": "pwa-512x512.png",
    "revision": "ebf68dd309661db33573edd703f21166"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "f1196172bc0358cc09f7a4602feb4f86"
  }, {
    "url": "manifest.webmanifest",
    "revision": "dd3200413e150fd31ce0374cc5f512fc"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));

}));
