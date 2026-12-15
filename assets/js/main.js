(function () {
  'use strict';

  const docEl = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Visually hidden polite live region for short announcements. */
  const createStatus = (id) => {
    const status = document.createElement('span');
    status.id = id;
    status.className = 'sr-only';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    document.body.appendChild(status);
    return status;
  };

  /* -----------------------------------------------------------------------
     Theme toggle
     -----------------------------------------------------------------------*/
  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    const themeStatus = createStatus('theme-status');
    const sync = () => {
      const isLight = docEl.dataset.theme === 'light';
      themeToggle.setAttribute('aria-pressed', isLight ? 'true' : 'false');
      themeToggle.setAttribute('aria-label', `Switch to ${isLight ? 'dark' : 'light'} theme`);
      themeToggle.title = `Switch to ${isLight ? 'dark' : 'light'} theme`;
    };
    sync();

    themeToggle.addEventListener('click', () => {
      const next = docEl.dataset.theme === 'light' ? 'dark' : 'light';
      docEl.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (e) {}
      sync();
      themeStatus.textContent = `${next[0].toUpperCase()}${next.slice(1)} theme enabled.`;
    });
  }

  /* -----------------------------------------------------------------------
     Footer year
     -----------------------------------------------------------------------*/
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* -----------------------------------------------------------------------
     Sticky nav border once the page scrolls
     -----------------------------------------------------------------------*/
  const nav = document.querySelector('.nav');
  if (nav) {
    const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* -----------------------------------------------------------------------
     Mobile menu
     -----------------------------------------------------------------------*/
  const hamburger = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobile-menu');
  if (hamburger && mobileMenu) {
    const menuLinks = Array.from(mobileMenu.querySelectorAll('a'));

    const closeMenu = () => {
      hamburger.classList.remove('is-open');
      hamburger.setAttribute('aria-expanded', 'false');
      hamburger.setAttribute('aria-label', 'Open menu');
      mobileMenu.hidden = true;
      document.body.style.overflow = '';
    };
    const openMenu = () => {
      hamburger.classList.add('is-open');
      hamburger.setAttribute('aria-expanded', 'true');
      hamburger.setAttribute('aria-label', 'Close menu');
      mobileMenu.hidden = false;
      document.body.style.overflow = 'hidden';
      if (menuLinks[0]) menuLinks[0].focus();
    };
    const closeAndRestoreFocus = () => {
      closeMenu();
      hamburger.focus();
    };

    closeMenu();
    hamburger.addEventListener('click', () => {
      if (mobileMenu.hidden) openMenu();
      else closeAndRestoreFocus();
    });
    menuLinks.forEach((a) => a.addEventListener('click', closeMenu));

    // Keep Tab inside the open menu: cycle between the toggle and the links.
    document.addEventListener('keydown', (e) => {
      if (mobileMenu.hidden) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        closeAndRestoreFocus();
        return;
      }
      if (e.key !== 'Tab') return;
      const ring = [hamburger, ...menuLinks];
      const i = ring.indexOf(document.activeElement);
      if (i === -1) return;
      const next = e.shiftKey ? (i - 1 + ring.length) % ring.length : (i + 1) % ring.length;
      e.preventDefault();
      ring[next].focus();
    });

    // Leaving the mobile breakpoint with the menu open would leave scroll locked.
    window.matchMedia('(min-width: 901px)').addEventListener('change', (mq) => {
      if (mq.matches && !mobileMenu.hidden) closeMenu();
    });
  }

  /* -----------------------------------------------------------------------
     Reveal on scroll. `js-ready` gates the hidden starting state in CSS, so
     content stays visible without JS or with reduced motion.
     -----------------------------------------------------------------------*/
  const reveals = document.querySelectorAll('.reveal');
  if (reveals.length && !reduced && 'IntersectionObserver' in window) {
    docEl.classList.add('js-ready');
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -60px 0px', threshold: 0.08 },
    );
    reveals.forEach((el) => io.observe(el));
  }

  /* -----------------------------------------------------------------------
     Active section in the nav
     -----------------------------------------------------------------------*/
  const navLinks = document.querySelectorAll('.nav-links a[href^="#"], .mobile-menu a[href^="#"]');
  const sections = Array.from(document.querySelectorAll('main section[id]'));
  if (navLinks.length && sections.length) {
    let ticking = false;
    const update = () => {
      ticking = false;
      const marker = window.scrollY + (nav ? nav.offsetHeight : 0) + 40;
      let activeId = '';
      sections.forEach((section) => {
        if (section.offsetTop <= marker) activeId = section.id;
      });
      navLinks.forEach((link) => {
        if (link.getAttribute('href').slice(1) === activeId) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    };
    const schedule = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
  }

  /* -----------------------------------------------------------------------
     Hero figure: a tiny Deployment controller.

     Nine replicas spread over three nodes. Pods are evicted now and then (or
     deleted by the visitor); the "ReplicaSet" notices, creates replacements,
     the "scheduler" places them on the least-loaded node, and they start.
     The event log mirrors what `kubectl get events` would show.
     -----------------------------------------------------------------------*/
  const initCluster = () => {
    const root = document.getElementById('cluster');
    if (!root) return;
    const queueEl = root.querySelector('[data-cluster-queue]');
    const nodesEl = root.querySelector('[data-cluster-nodes]');
    const logEl = root.querySelector('[data-cluster-log]');
    const statusEl = root.querySelector('[data-cluster-status]');
    const healthEl = root.querySelector('.cluster-health');
    const chaosBtn = root.querySelector('[data-cluster-chaos]');
    if (!queueEl || !nodesEl || !logEl || !statusEl) return;

    const CAPACITY = 4;
    const BASE_REPLICAS = 9;
    const pods = new Map();
    let desired = BASE_REPLICAS;
    let now = performance.now();
    let settled = true;
    let nextChaos = now + 4000;
    let nextScale = now + 26000;
    let nextCreate = 0;
    let timer = null;
    let visible = false;

    const rand = (n) => Math.floor(Math.random() * n);
    const suffix = () => Array.from({ length: 5 }, () => 'bcdfghjklmnpqrstvwxz2456789'[rand(27)]).join('');

    // Build nodes fresh (replaces the static no-JS markup).
    nodesEl.textContent = '';
    const nodes = ['node-a', 'node-b', 'node-c'].map((name) => {
      const el = document.createElement('div');
      el.className = 'node';
      const head = document.createElement('div');
      head.className = 'node-head mono';
      const label = document.createElement('span');
      label.textContent = name;
      const count = document.createElement('span');
      head.append(label, count);
      const slotsEl = document.createElement('div');
      slotsEl.className = 'slots';
      const slotEls = Array.from({ length: CAPACITY }, () => {
        const s = document.createElement('div');
        s.className = 'slot';
        slotsEl.appendChild(s);
        return s;
      });
      el.append(head, slotsEl);
      nodesEl.appendChild(el);
      return { name, count, slotEls, slots: new Array(CAPACITY).fill(null) };
    });

    const used = (node) => node.slots.filter(Boolean).length;

    const clock = () => new Date().toTimeString().slice(0, 8);
    const log = (reason, message, tone) => {
      const li = document.createElement('li');
      const time = document.createElement('time');
      time.textContent = clock();
      const ev = document.createElement('b');
      ev.className = `ev ev-${tone || 'normal'}`;
      ev.textContent = reason;
      const msg = document.createElement('span');
      msg.textContent = message;
      li.append(time, ev, msg);
      logEl.appendChild(li);
      while (logEl.children.length > 5) logEl.firstElementChild.remove();
    };

    const setState = (pod, state) => {
      pod.state = state;
      pod.el.dataset.state = state;
    };

    const makePod = () => {
      const id = `site-${suffix()}`;
      const el = document.createElement('span');
      el.className = 'pod';
      el.dataset.id = id;
      el.title = id;
      const pod = { id, el, state: 'pending', node: null, slot: -1, born: now, warned: false };
      setState(pod, 'pending');
      pods.set(id, pod);
      return pod;
    };

    const place = (pod, node) => {
      const slot = node.slots.indexOf(null);
      node.slots[slot] = pod.id;
      pod.node = node;
      pod.slot = slot;
      node.slotEls[slot].appendChild(pod.el);
    };

    const remove = (pod) => {
      if (pod.node) pod.node.slots[pod.slot] = null;
      pod.el.remove();
      pods.delete(pod.id);
    };

    const live = () => Array.from(pods.values()).filter((p) => p.state !== 'failing' && p.state !== 'terminating');

    const render = () => {
      let ready = 0;
      pods.forEach((p) => { if (p.state === 'running') ready += 1; });
      const ok = ready === desired && live().length === desired;
      statusEl.textContent = `ready ${ready}/${desired}`;
      if (healthEl) healthEl.dataset.health = ok ? 'ok' : 'busy';
      nodes.forEach((n) => { n.count.textContent = `${used(n)}/${CAPACITY}`; });
      return ok;
    };

    // Seed: nine running pods, three per node, and a log with real timestamps.
    for (let i = 0; i < BASE_REPLICAS; i += 1) {
      const pod = makePod();
      place(pod, nodes[i % nodes.length]);
      setState(pod, 'running');
    }
    logEl.textContent = '';
    log('ScalingReplicaSet', `Scaled up replica set site to ${BASE_REPLICAS}`, 'normal');
    log('Ready', `${BASE_REPLICAS}/${BASE_REPLICAS} replicas available`, 'ok');
    render();

    const kill = (pod, byVisitor) => {
      if (!pod || (pod.state !== 'running' && pod.state !== 'creating')) return;
      if (byVisitor) {
        setState(pod, 'terminating');
        pod.goneAt = now + 700;
        log('Killing', `${pod.id} deleted by you`, 'bad');
      } else {
        setState(pod, 'failing');
        pod.failAt = now + 1300;
        log('Evicted', `${pod.id}: ${pod.node.name} memory pressure`, 'warn');
      }
      settled = false;
      wake();
    };

    const step = () => {
      now = performance.now();

      // Kubelet: advance pod lifecycles.
      pods.forEach((pod) => {
        if (pod.state === 'failing' && now >= pod.failAt) {
          setState(pod, 'terminating');
          pod.goneAt = now + 600;
        } else if (pod.state === 'terminating' && now >= pod.goneAt) {
          remove(pod);
        } else if (pod.state === 'creating' && now >= pod.readyAt) {
          setState(pod, 'running');
          log('Started', `${pod.id} running on ${pod.node.name}`, 'ok');
        }
      });

      // ReplicaSet controller: converge on the desired count, one change at a time.
      const current = live();
      if (current.length < desired && now >= nextCreate) {
        const pod = makePod();
        queueEl.appendChild(pod.el);
        log('SuccessfulCreate', `Created pod ${pod.id}`, 'normal');
        nextCreate = now + 380;
        settled = false;
      } else if (current.length > desired) {
        const order = { pending: 0, creating: 1, running: 2 };
        const victim = current.sort((a, b) => order[a.state] - order[b.state] || b.born - a.born)[0];
        setState(victim, 'terminating');
        victim.goneAt = now + 600;
        log('Killing', `${victim.id} scaled down`, 'normal');
        settled = false;
      }

      // Scheduler: bind the oldest pending pod to the least-loaded node with room.
      const pending = Array.from(pods.values()).find((p) => p.state === 'pending' && now - p.born > 550);
      if (pending) {
        const candidates = nodes.filter((n) => used(n) < CAPACITY);
        if (candidates.length) {
          const least = Math.min(...candidates.map(used));
          const best = candidates.filter((n) => used(n) === least);
          const node = best[rand(best.length)];
          place(pending, node);
          setState(pending, 'creating');
          pending.readyAt = now + 1100 + rand(1100);
          log('Scheduled', `Assigned ${pending.id} to ${node.name}`, 'normal');
        } else if (!pending.warned) {
          pending.warned = true;
          log('FailedScheduling', '0/3 nodes available: insufficient pods', 'warn');
        }
      }

      // Background chaos and a gentle scale wave, unless motion is reduced.
      if (!reduced) {
        if (now >= nextChaos) {
          const running = Array.from(pods.values()).filter((p) => p.state === 'running');
          if (running.length) kill(running[rand(running.length)], false);
          nextChaos = now + 6500 + rand(4500);
        }
        if (now >= nextScale) {
          desired = desired === BASE_REPLICAS ? BASE_REPLICAS + 2 : BASE_REPLICAS;
          log('ScalingReplicaSet', `Scaled replica set site to ${desired}`, 'normal');
          settled = false;
          nextScale = now + 24000 + rand(10000);
        }
      }

      const ok = render();
      if (ok && !settled) {
        settled = true;
        log('Ready', `${desired}/${desired} replicas available`, 'ok');
      }
    };

    function run() {
      if (timer) return;
      timer = window.setInterval(step, 320);
    }
    function pause() {
      window.clearInterval(timer);
      timer = null;
    }
    function wake() {
      if (visible && !document.hidden) run();
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
        if (visible && !document.hidden) {
          // Don't fire a backlog of chaos after being off-screen for a while.
          now = performance.now();
          nextChaos = Math.max(nextChaos, now + 2500);
          nextScale = Math.max(nextScale, now + 12000);
          run();
        } else {
          pause();
        }
      }).observe(root);
    } else {
      visible = true;
      run();
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) pause();
      else wake();
    });

    nodesEl.addEventListener('click', (e) => {
      const el = e.target.closest('.pod');
      if (el) kill(pods.get(el.dataset.id), true);
    });
    if (chaosBtn) {
      chaosBtn.addEventListener('click', () => {
        const running = Array.from(pods.values()).filter((p) => p.state === 'running');
        if (running.length) kill(running[rand(running.length)], true);
      });
    }
  };
  initCluster();

  /* -----------------------------------------------------------------------
     Projects carousel: native scroll-snap, plus buttons, a progress thumb,
     a counter and mouse drag.
     -----------------------------------------------------------------------*/
  const initCarousel = () => {
    const track = document.getElementById('project-track');
    const prev = document.getElementById('carousel-prev');
    const next = document.getElementById('carousel-next');
    const count = document.getElementById('carousel-count');
    const thumb = document.getElementById('carousel-thumb');
    if (!track || !prev || !next) return;
    const slides = Array.from(track.children);
    const total = slides.length;
    const pad = (n) => String(n).padStart(2, '0');

    const stepSize = () => {
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      return slides[0].getBoundingClientRect().width + gap;
    };

    let frame = 0;
    const update = () => {
      frame = 0;
      const max = track.scrollWidth - track.clientWidth;
      const x = track.scrollLeft;
      prev.disabled = x <= 2;
      next.disabled = x >= max - 2;
      const index = x >= max - 2 ? total : Math.min(total, Math.round(x / stepSize()) + 1);
      if (count) count.textContent = `${pad(index)} / ${pad(total)}`;
      if (thumb) {
        const ratio = track.scrollWidth ? track.clientWidth / track.scrollWidth : 1;
        thumb.style.width = `${Math.max(ratio, 0.08) * 100}%`;
        const travel = (1 - Math.max(ratio, 0.08)) / Math.max(ratio, 0.08);
        thumb.style.transform = `translateX(${max > 0 ? (x / max) * travel * 100 : 0}%)`;
      }
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };

    const go = (dir) => {
      track.scrollBy({ left: dir * stepSize(), behavior: reduced ? 'auto' : 'smooth' });
    };
    prev.addEventListener('click', () => go(-1));
    next.addEventListener('click', () => go(1));
    track.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    update();

    // Mouse drag. Touch and trackpads already scroll natively.
    let drag = null;
    let suppressClick = false;
    track.addEventListener('dragstart', (e) => e.preventDefault());
    track.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { x: e.clientX, left: track.scrollLeft, moved: false, id: e.pointerId };
    });
    track.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) > 5) {
        drag.moved = true;
        track.classList.add('is-dragging');
        track.setPointerCapture(drag.id);
      }
      if (drag.moved) track.scrollLeft = drag.left - dx;
    });
    const endDrag = () => {
      if (!drag) return;
      const moved = drag.moved;
      drag = null;
      if (!moved) return;
      suppressClick = true;
      const size = stepSize();
      const target = Math.round(track.scrollLeft / size) * size;
      track.classList.remove('is-dragging');
      track.scrollTo({ left: target, behavior: reduced ? 'auto' : 'smooth' });
      window.setTimeout(() => { suppressClick = false; }, 0);
    };
    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointercancel', endDrag);
    track.addEventListener('click', (e) => {
      if (suppressClick) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
  };
  initCarousel();

  /* -----------------------------------------------------------------------
     Copy-to-clipboard buttons
     -----------------------------------------------------------------------*/
  const copyButtons = document.querySelectorAll('[data-copy]');
  if (copyButtons.length) {
    const copyStatus = createStatus('copy-status');
    copyButtons.forEach((btn) => {
      const label = btn.textContent;
      btn.addEventListener('click', async () => {
        let done = false;
        try {
          await navigator.clipboard.writeText(btn.dataset.copy);
          done = true;
        } catch (e) {
          done = false;
        }
        btn.textContent = done ? 'Copied' : 'Copy failed';
        copyStatus.textContent = done ? 'Email address copied to clipboard.' : 'Could not copy. Select the address and copy it manually.';
        window.setTimeout(() => {
          btn.textContent = label;
          copyStatus.textContent = '';
        }, 1800);
      });
    });
  }
})();
