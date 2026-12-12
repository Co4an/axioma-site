(function (global) {
  'use strict';

  var Axioma = global.Axioma = global.Axioma || {};

  Axioma.initLiquidGlassNav = function initLiquidGlassNav(options) {
    var opts = options || {};
    var header = document.getElementById('site-header');
    if (!header) return null;

    var bar = header.querySelector('.lg-bar');
    var nav = header.querySelector('.lg-nav');
    var lens = header.querySelector('.lg-lens');
    var links = Array.from(header.querySelectorAll('.lg-link'));
    var menuBtn = document.getElementById('lg-menu-btn');
    var sheet = document.getElementById('lg-mobile-sheet');
    var scrim = document.getElementById('lg-sheet-scrim');
    var prefersReduced = global.matchMedia('(prefers-reduced-motion: reduce)').matches;

    var sectionToNav = {
      ecosystem: 'ecosystem',
      cockpit: 'cockpit',
      enclave: 'cockpit',
      services: 'services',
      proof: 'proof',
      knowledge: 'knowledge',
      steps: 'knowledge',
      contacts: 'contacts'
    };

    var activeTarget = opts.staticActiveTarget || opts.defaultTarget || null;
    var hoveredLink = null;

    /* Click-to-scroll lock state prevents intermediate-section strobe during smooth scrolling */
    var scrollLockUntil = 0;
    var lockedTarget = null;
    var lockedTheme = null;
    var settleTimer = null;

    function findActiveLink() {
      if (opts.staticTheme || opts.staticActiveTarget) {
        return links.find(function (l) {
          return (
            (opts.staticActiveTarget && l.getAttribute('data-nav-target') === opts.staticActiveTarget) ||
            l.getAttribute('aria-current') === 'page' ||
            l.classList.contains('is-active')
          );
        }) || null;
      }
      if (!activeTarget) return null;
      return links.find(function (l) {
        return l.getAttribute('data-nav-target') === activeTarget;
      }) || null;
    }

    function positionLens(targetLink) {
      if (!lens || !nav) return;
      if (!targetLink || global.innerWidth < 1040) {
        lens.classList.remove('is-visible');
        return;
      }
      var x = targetLink.offsetLeft;
      var w = targetLink.offsetWidth;
      if (!w) {
        lens.classList.remove('is-visible');
        return;
      }
      lens.style.width = w + 'px';
      lens.style.transform = 'translate3d(' + x + 'px, 0, 0)';
      lens.classList.add('is-visible');
    }

    function syncActiveLinks() {
      if (!opts.staticTheme && !opts.staticActiveTarget) {
        links.forEach(function (link) {
          var isMatch = activeTarget && link.getAttribute('data-nav-target') === activeTarget;
          link.classList.toggle('is-active', Boolean(isMatch));
        });
      } else if (opts.staticActiveTarget) {
        links.forEach(function (link) {
          var isStatic = link.getAttribute('data-nav-target') === opts.staticActiveTarget;
          link.classList.toggle('is-active', isStatic);
        });
      }
      positionLens(hoveredLink || findActiveLink());
    }

    function getVisibleThemedSections() {
      return Array.from(document.querySelectorAll('main section[data-theme]')).filter(function (sec) {
        return !sec.closest('[hidden]') && sec.offsetHeight > 0;
      });
    }

    function resolveSectionTarget(sec) {
      if (!sec) return null;
      var explicitGroup = sec.getAttribute('data-nav-group');
      if (explicitGroup) return explicitGroup;
      if (sec.id && sectionToNav[sec.id]) return sectionToNav[sec.id];
      return null;
    }

    function clearScrollLock() {
      scrollLockUntil = 0;
      lockedTarget = null;
      lockedTheme = null;
      if (settleTimer) {
        clearTimeout(settleTimer);
        settleTimer = null;
      }
    }

    function updateScrollState() {
      header.classList.toggle('is-scrolled', global.scrollY > 36);

      if (opts.staticTheme) {
        header.setAttribute('data-glass-theme', opts.staticTheme);
        syncActiveLinks();
        return;
      }

      /* Maintain locked state while programmatic smooth scroll is traveling */
      if (scrollLockUntil && Date.now() < scrollLockUntil) {
        if (lockedTheme) header.setAttribute('data-glass-theme', lockedTheme);
        if (!opts.staticActiveTarget) activeTarget = lockedTarget;
        syncActiveLinks();
        return;
      }
      if (scrollLockUntil) clearScrollLock();

      /* Separate probes: capsule center for theme polarity, and 80px into viewport for active tab */
      var themeProbeY = global.scrollY + 42;
      var sectionProbeY = global.scrollY + 80;
      var nextTheme = 'dark';
      var nextTarget = opts.staticActiveTarget || null;
      var themedSections = getVisibleThemedSections();

      themedSections.forEach(function (sec) {
        var rect = sec.getBoundingClientRect();
        var top = rect.top + global.scrollY;
        var bottom = top + rect.height;

        if (themeProbeY >= top && themeProbeY < bottom) {
          nextTheme = sec.getAttribute('data-theme') || 'dark';
        }
        if (!opts.staticActiveTarget && sectionProbeY >= top && sectionProbeY < bottom) {
          nextTarget = resolveSectionTarget(sec);
        }
      });

      /* Bottom-of-page fallback ensures Contacts always activates even on tall viewports */
      var docEl = document.documentElement;
      if (!opts.staticActiveTarget && global.innerHeight + global.scrollY >= docEl.scrollHeight - 40) {
        var contactsSec = document.getElementById('contacts');
        if (contactsSec) {
          nextTarget = 'contacts';
        }
      }

      header.setAttribute('data-glass-theme', nextTheme);
      activeTarget = nextTarget;
      syncActiveLinks();
    }

    var scrollTick = false;
    global.addEventListener('scroll', function () {
      if (scrollLockUntil) {
        if (settleTimer) clearTimeout(settleTimer);
        settleTimer = setTimeout(function () {
          clearScrollLock();
          updateScrollState();
        }, 140);
      }

      if (!scrollTick) {
        scrollTick = true;
        global.requestAnimationFrame(function () {
          scrollTick = false;
          updateScrollState();
        });
      }
    }, { passive: true });

    /* Cancel lock immediately if user manually interrupts smooth scroll */
    ['wheel', 'touchstart'].forEach(function (evtName) {
      global.addEventListener(evtName, function () {
        if (scrollLockUntil) {
          clearScrollLock();
        }
      }, { passive: true });
    });

    document.addEventListener('pointerdown', function (e) {
      if (scrollLockUntil && !header.contains(e.target)) {
        clearScrollLock();
      }
    }, { passive: true });

    document.addEventListener('keydown', function (e) {
      if (scrollLockUntil && ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].indexOf(e.key) !== -1) {
        clearScrollLock();
      }
    });

    /* Click handler on in-page hash links for instant lock + smooth lens glide */
    function bindAnchorClick(anchor) {
      var href = anchor.getAttribute('href');
      if (!href || href.charAt(0) !== '#') return;

      anchor.addEventListener('click', function () {
        if (opts.staticTheme) return;
        var targetSec = null;
        try {
          targetSec = document.querySelector(href);
        } catch (err) {
          targetSec = null;
        }
        if (!targetSec) return;

        var navTarget = anchor.getAttribute('data-nav-target') || resolveSectionTarget(targetSec);
        var targetTheme = targetSec.getAttribute('data-theme') || 'dark';

        lockedTarget = navTarget;
        lockedTheme = targetTheme;
        scrollLockUntil = Date.now() + 950;

        header.setAttribute('data-glass-theme', targetTheme);
        activeTarget = navTarget;
        syncActiveLinks();

        if (settleTimer) clearTimeout(settleTimer);
        settleTimer = setTimeout(function () {
          clearScrollLock();
          updateScrollState();
        }, 980);
      });
    }

    header.querySelectorAll('a[href^="#"]').forEach(bindAnchorClick);

    /* Sliding Glass Lens on Hover & Keyboard Focus */
    links.forEach(function (link) {
      link.addEventListener('mouseenter', function () {
        hoveredLink = link;
        positionLens(link);
      });
      link.addEventListener('focus', function () {
        positionLens(link);
      });
    });

    if (nav) {
      nav.addEventListener('mouseleave', function () {
        hoveredLink = null;
        positionLens(findActiveLink());
      });
      nav.addEventListener('focusout', function (e) {
        if (!nav.contains(e.relatedTarget)) {
          positionLens(hoveredLink || findActiveLink());
        }
      });
    }

    /* Pointer Specular Glare on the Liquid Glass Capsule */
    if (bar && !prefersReduced) {
      var glareTick = false;
      var lastX = 0;
      var lastY = 0;

      bar.addEventListener('pointerenter', function (e) {
        if (e.pointerType === 'touch') return;
        bar.classList.add('is-pointer-active');
      });

      bar.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch') return;
        var rect = bar.getBoundingClientRect();
        lastX = Math.round(e.clientX - rect.left);
        lastY = Math.round(e.clientY - rect.top);
        if (!glareTick) {
          glareTick = true;
          global.requestAnimationFrame(function () {
            glareTick = false;
            bar.style.setProperty('--lg-mx', lastX + 'px');
            bar.style.setProperty('--lg-my', lastY + 'px');
          });
        }
      });

      bar.addEventListener('pointerleave', function () {
        bar.classList.remove('is-pointer-active');
      });
    }

    /* Mobile Liquid Glass Sheet */
    function setSheetOpen(open) {
      if (!sheet || !menuBtn) return;
      sheet.classList.toggle('is-open', open);
      sheet.setAttribute('aria-hidden', open ? 'false' : 'true');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.setAttribute('aria-label', open ? 'Закрыть меню навигации' : 'Открыть меню навигации');
      if (scrim) scrim.classList.toggle('is-open', open);

      if (open) {
        sheet.focus({ preventScroll: true });
      }
    }

    if (menuBtn && sheet) {
      menuBtn.addEventListener('click', function () {
        setSheetOpen(!sheet.classList.contains('is-open'));
      });

      sheet.querySelectorAll('a').forEach(function (a) {
        a.addEventListener('click', function () {
          setSheetOpen(false);
        });
      });
    }

    if (scrim) {
      scrim.addEventListener('click', function () {
        setSheetOpen(false);
        if (menuBtn) menuBtn.focus();
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && sheet && sheet.classList.contains('is-open')) {
        setSheetOpen(false);
        if (menuBtn) menuBtn.focus();
      }
    });

    global.addEventListener('resize', function () {
      if (global.innerWidth >= 1040 && sheet && sheet.classList.contains('is-open')) {
        setSheetOpen(false);
      }
      positionLens(hoveredLink || findActiveLink());
    });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        positionLens(hoveredLink || findActiveLink());
      });
    }

    updateScrollState();

    return {
      setSheetOpen: setSheetOpen,
      refresh: updateScrollState
    };
  };
})(window);
