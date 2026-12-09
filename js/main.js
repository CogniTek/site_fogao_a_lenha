/* Fogão a Lenha — JavaScript vanilla. Tudo é aprimoramento progressivo: sem JS o conteúdo permanece visível. */
(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const desktop = matchMedia('(min-width:1081px) and (hover:hover)').matches;
  const body = document.body;


  /* Header: compacto e sólido após rolar */
  const header = $('.header');
  const hero = $('#inicio');
  const barra = $('#barra');
  let tick = false;
  const onScroll = () => {
    tick = false;
    const y = scrollY;
    header.classList.toggle('is-solid', y > 40);
    barra.classList.toggle('is-on', y > hero.offsetHeight * .6);
  };
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* Menu "Como chegar" (desktop) */
  const rBtn = $('.rotas__btn'), rLista = $('#rotas-lista');
  const fechaRotas = () => { rLista.classList.remove('is-open'); rBtn.setAttribute('aria-expanded', 'false'); };
  rBtn.addEventListener('click', e => {
    e.stopPropagation();
    const abre = !rLista.classList.contains('is-open');
    rLista.classList.toggle('is-open', abre); rBtn.setAttribute('aria-expanded', abre);
  });
  document.addEventListener('click', e => { if (!rLista.contains(e.target)) fechaRotas(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { fechaRotas(); fechaMenu(); } });

  /* Menu mobile */
  const burger = $('.burger'), painel = $('#painel');
  const abreMenu = () => {
    painel.classList.add('is-open'); body.classList.add('menu-aberto'); body.style.overflow = 'hidden';
    burger.setAttribute('aria-expanded', 'true'); burger.setAttribute('aria-label', 'Fechar menu');
  };
  function fechaMenu() {
    if (!painel.classList.contains('is-open')) return;
    painel.classList.remove('is-open'); body.classList.remove('menu-aberto'); body.style.overflow = '';
    burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Abrir menu');
  }
  burger.addEventListener('click', () => painel.classList.contains('is-open') ? fechaMenu() : abreMenu());
  $$('a', painel).forEach(a => a.addEventListener('click', fechaMenu));
  // painel fora de vista não deve receber foco
  new MutationObserver(() => painel.toggleAttribute('inert', !painel.classList.contains('is-open')))
    .observe(painel, { attributes: true, attributeFilter: ['class'] });
  painel.setAttribute('inert', '');
  matchMedia('(min-width:1081px)').addEventListener('change', fechaMenu);

  /* Seção ativa na navegação */
  const links = $$('.nav a[href^="#"]:not(.btn)');
  const mapa = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
  const alvos = ['inicio', 'essencia', 'gastronomia', 'ambiente', 'unidades', 'contato'].map(id => document.getElementById(id));
  const ativa = id => links.forEach(a => a.removeAttribute('aria-current')) || (mapa.get(id) && mapa.get(id).setAttribute('aria-current', 'true'));
  const ioNav = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) ativa(e.target.id); }), { rootMargin: '-45% 0px -50% 0px' });
  alvos.forEach(t => t && ioNav.observe(t));
  // reputação e convite pertencem visualmente a "Unidades"/"Contato"
  [['reputacao', 'unidades'], ['convite', 'contato']].forEach(([id, pai]) => {
    const t = document.getElementById(id);
    t && new IntersectionObserver(es => es.forEach(e => e.isIntersecting && ativa(pai)), { rootMargin: '-45% 0px -50% 0px' }).observe(t);
  });

  /* Revelações por rolagem (cada tipo tem seu efeito em CSS via data-r) */
  // Elementos com clip-path total não "intersectam": para máscaras observa-se o contêiner.
  const io = new IntersectionObserver((es, o) => es.forEach(e => {
    if (e.isIntersecting) { (e.target._r || [e.target]).forEach(t => t.classList.add('in')); o.unobserve(e.target); }
  }), { rootMargin: '0px 0px -12% 0px', threshold: .08 });
  const grupos = new Map();
  $$('[data-r], .convite').forEach(el => {
    if (el.dataset.r === 'mask') {
      const pai = el.parentElement;
      (grupos.get(pai) || grupos.set(pai, []).get(pai)).push(el);
    } else io.observe(el);
  });
  grupos.forEach((filhos, pai) => { pai._r = filhos; io.observe(pai); });

  /* Tudo abaixo da dobra (parallax, WhatsApp, contagem, vídeo, mapas, galerias, lightbox) inicia quando o navegador está ocioso,
     para não competir com a renderização do hero (LCP) */
  const quandoOcioso = cb => ('requestIdleCallback' in window ? requestIdleCallback(cb, { timeout: 1800 }) : setTimeout(cb, 250));
  quandoOcioso(() => {
  /* Parallax suave (interlúdio e convite final); intensidade menor no mobile e desligado com "reduzir movimento" */
    if (!reduzido) $$('[data-parallax]').forEach(par => {
      const forca = desktop ? 12 : 6;
      const sec = par.parentElement;
      let visivel = false, raf = 0;
      const move = () => {
        raf = 0;
        const r = sec.getBoundingClientRect();
        const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight; // -1..1
        par.style.transform = `translate3d(0,${(p * -forca).toFixed(2)}%,0)`;
      };
      new IntersectionObserver(es => { visivel = es[0].isIntersecting; if (visivel) move(); }).observe(sec);
      addEventListener('scroll', () => { if (visivel && !raf) raf = requestAnimationFrame(move); }, { passive: true });
    });

    /* Contagem animada das notas e quantidades de avaliações (valor final sempre no HTML; leitores de tela leem o valor final) */
    const contadores = $$('[data-count]');
    if (contadores.length) {
      const fmt = (v, d) => v.toFixed(d).replace('.', ',');
      contadores.forEach(el => {
        el.style.display = 'inline-block';
        el.style.minWidth = el.getBoundingClientRect().width + 'px';   // evita "pulos" de largura durante a contagem
        if (!reduzido) el.textContent = fmt(0, +el.dataset.dec);
      });
      if (!reduzido) {
        const conta = el => {
          const fim = parseFloat(el.dataset.count), d = +el.dataset.dec, dur = 1900, t0 = performance.now();
          const passo = t => {
            const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
            el.textContent = fmt(fim * e, d);
            if (p < 1) requestAnimationFrame(passo);
          };
          requestAnimationFrame(passo);
        };
        const ioC = new IntersectionObserver((es, o) => es.forEach(e => {
          if (e.isIntersecting) { $$('[data-count]', e.target).forEach(el => setTimeout(() => conta(el), 350)); o.unobserve(e.target); }
        }), { threshold: .35 });
        $$('.rep__item').forEach(i => ioC.observe(i));
      }
    }

    /* WhatsApp: botão flutuante e botões de reserva abrem o seletor de unidade */
    const wa = $('#wa'), waBtn = $('#wa-btn'), waPainel = $('#wa-painel');
    wa.hidden = false;
    const waToggle = abre => {
      abre = abre ?? waPainel.hidden;
      waPainel.hidden = !abre; waBtn.setAttribute('aria-expanded', abre);
      if (abre) $('a', waPainel).focus();
    };
    waBtn.addEventListener('click', () => waToggle());
    $$('[data-wa-open]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); waToggle(true); }));
    document.addEventListener('click', e => { if (!waPainel.hidden && !wa.contains(e.target) && !e.target.closest('[data-wa-open]')) waToggle(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !waPainel.hidden) { waToggle(false); waBtn.focus(); } });

    /* Vídeo da Essência: toca só quando visível, em silêncio e em loop; botão de pausa; sem autoplay com "reduzir movimento" */
    const vid = $('#vid-essencia'), vBtn = $('#vid-btn');
    if (vid && vBtn) {
      vBtn.hidden = false;
    if (vid.dataset.poster) vid.poster = vid.dataset.poster;
      let userPausou = reduzido, visivel = false;
      const pinta = () => { vBtn.classList.toggle('is-paused', vid.paused); vBtn.setAttribute('aria-label', vid.paused ? 'Reproduzir o vídeo' : 'Pausar o vídeo'); };
      const tenta = () => {
        if (visivel && !userPausou && !document.hidden) vid.play().catch(() => {});
        else vid.pause();
      };
      vid.addEventListener('play', pinta); vid.addEventListener('pause', pinta);
      vBtn.addEventListener('click', () => { userPausou = !vid.paused; vid.paused ? (userPausou = false, vid.play().catch(() => {})) : vid.pause(); });
      new IntersectionObserver(es => { visivel = es[0].isIntersecting; tenta(); }, { threshold: .4 }).observe(vid);
      document.addEventListener('visibilitychange', tenta);
      pinta();
    }

    /* Mapas sob demanda */
    $$('.mapa').forEach(m => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'mapa__btn'; b.textContent = 'Ver mapa nesta página';
      b.addEventListener('click', () => {
        const f = document.createElement('iframe');
        f.src = `https://www.google.com/maps?q=${m.dataset.mapa}&output=embed`;
        f.title = m.dataset.titulo; f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade';
        m.replaceChildren(f);
      });
      m.append(b);
    });

    /* Galeria horizontal com rotação automática (pausa: hover, foco, toque, fora da tela, lightbox, botão) */
    const gal = $('.galeria');
    const faixa = $('#faixa');
    const slides = $$('.slide', faixa);
    const pontos = $('#pontos');
    const prev = $('#g-prev'), next = $('#g-next'), play = $('#g-play');
    const DUR = 8500;
    gal.style.setProperty('--dur', DUR + 'ms');
    $('#g-total').textContent = String(slides.length).padStart(2, '0');
    const segs = slides.map((_, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'seg'; b.setAttribute('aria-label', `Ir para a fotografia ${i + 1} de ${slides.length}`);
      b.append(document.createElement('i'));
      b.addEventListener('click', () => irPara(i));
      pontos.append(b); return b;
    });
    let ativo = -1, userPausou = false, noHover = false, noFoco = false, fora = true, lbAberto = false;
    const padL = () => parseFloat(getComputedStyle(faixa).paddingLeft) || 0;
    const alvo = i => slides[i].offsetLeft - padL();
    let anim = 0, travaAte = 0;
    // rolagem própria, lenta e com aceleração suave (o smooth nativo é rápido demais)
    const rolaPara = x => {
      cancelAnimationFrame(anim);
      if (reduzido) { faixa.scrollLeft = x; return; }
      const x0 = faixa.scrollLeft, dist = x - x0, dur = Math.min(1500, 700 + Math.abs(dist) * .35), t0 = performance.now();
      faixa.style.scrollSnapType = 'none';
      const passo = t => {
        const p = Math.min(1, (t - t0) / dur), e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        faixa.scrollLeft = x0 + dist * e;
        if (p < 1) anim = requestAnimationFrame(passo); else faixa.style.scrollSnapType = '';
      };
      anim = requestAnimationFrame(passo);
    };
    const irPara = i => {
      i = (i + slides.length) % slides.length;
      travaAte = performance.now() + 1800;       // ignora a sincronização por rolagem durante o movimento
      rolaPara(alvo(i));
      setAtivo(i);
    };
    const setAtivo = k => {
      if (k === ativo) return;
      ativo = k;
      slides.forEach((s, i) => s.classList.toggle('is-on', i === k));
      segs.forEach((s, i) => { s.classList.remove('on'); s.removeAttribute('aria-current'); });
      void gal.offsetWidth;                       // reinicia a animação de progresso
      segs[k].classList.add('on'); segs[k].setAttribute('aria-current', 'true');
      $('#g-atual').textContent = String(k + 1).padStart(2, '0');
    };
    const maisProximo = () => {
      const x = faixa.scrollLeft + padL();
      let k = 0, d = Infinity;
      slides.forEach((s, i) => { const v = Math.abs(s.offsetLeft - x); if (v < d) { d = v; k = i; } });
      return k;
    };
    // avanço automático: dispara quando a barra de progresso termina
    segs.forEach((s, i) => $('i', s).addEventListener('animationend', () => { if (i === ativo) irPara(ativo + 1); }));
    const atualizaPausa = () => gal.classList.toggle('is-paused', userPausou || noHover || noFoco || fora || lbAberto || document.hidden);
    if (reduzido) { gal.classList.add('sem-auto'); }       // sem movimento automático para quem prefere menos animação
    play.addEventListener('click', () => {
      userPausou = !userPausou;
      gal.classList.toggle('is-userpaused', userPausou);
      play.setAttribute('aria-label', userPausou ? 'Retomar a rotação automática' : 'Pausar a rotação automática');
      atualizaPausa();
    });
    faixa.addEventListener('scroll', () => { if (performance.now() > travaAte) requestAnimationFrame(() => setAtivo(maisProximo())); }, { passive: true });
    gal.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { noHover = true; atualizaPausa(); } });
    gal.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { noHover = false; atualizaPausa(); } });
    gal.addEventListener('touchstart', () => { noHover = true; atualizaPausa(); }, { passive: true });
    gal.addEventListener('touchend', () => setTimeout(() => { noHover = false; atualizaPausa(); }, 1800), { passive: true });
    gal.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) { noFoco = true; atualizaPausa(); } });
    gal.addEventListener('focusout', () => { noFoco = false; atualizaPausa(); });
    document.addEventListener('visibilitychange', atualizaPausa);
    new IntersectionObserver(es => { fora = !es[0].isIntersecting; atualizaPausa(); }, { threshold: .35 }).observe(gal);
    prev.addEventListener('click', () => irPara(ativo - 1));
    next.addEventListener('click', () => irPara(ativo + 1));
    faixa.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); irPara(ativo + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); irPara(ativo - 1); }
    });
    const iniciaGal = () => { faixa.scrollLeft = 0; setAtivo(0); atualizaPausa(); };
    addEventListener('load', iniciaGal);
    addEventListener('resize', () => { faixa.scrollLeft = alvo(Math.max(ativo, 0)); });
    iniciaGal();

    /* Mural da Gastronomia: "ver mais" */
    const mural = $('#mural'), muralMais = $('#mural-mais');
    const muralBtns = () => $$('.mural__li:not([hidden]) [data-gl]', mural);
    if (muralMais) muralMais.addEventListener('click', () => {
      const abre = muralMais.getAttribute('aria-expanded') !== 'true';
      $$('[data-extra]', mural).forEach(li => { li.hidden = !abre; li.classList.add('in'); });
      muralMais.setAttribute('aria-expanded', abre);
      muralMais.textContent = abre ? 'Ver menos fotos' : 'Ver mais fotos';
      if (!abre) mural.scrollIntoView({ block: 'nearest' });
    });

    /* Lightbox acessível (<dialog>: foco preso, Esc nativo) — serve ao carrossel e ao mural */
    const lb = $('#lightbox'), lbImg = $('#lb-img'), lbLeg = $('#lb-leg');
    let idx = 0, opener = null, lista = [], doCarrossel = false;
    const mostra = i => {
      idx = (i + lista.length) % lista.length;
      const img = lista[idx];
      lbImg.src = img.dataset.full || img.src; lbImg.alt = img.alt;
      lbLeg.textContent = img.dataset.unit || '';
    };
    const abreLb = (imgs, i, btn, carrossel) => { lista = imgs; doCarrossel = carrossel; opener = btn; mostra(i); lbAberto = true; atualizaPausa(); lb.showModal(); };
    $$('[data-lb]').forEach(b => b.addEventListener('click', () => abreLb(slides.map(s => $('img', s)), +b.dataset.lb, b, true)));
    $$('[data-gl]').forEach(b => b.addEventListener('click', () => {
      const btns = muralBtns();
      abreLb(btns.map(x => $('img', x)), btns.indexOf(b), b, false);
    }));
    $('#lb-prev').addEventListener('click', () => mostra(idx - 1));
    $('#lb-next').addEventListener('click', () => mostra(idx + 1));
    $('#lb-x').addEventListener('click', () => lb.close());
    lb.addEventListener('close', () => { lbAberto = false; opener && opener.focus(); if (doCarrossel) irPara(idx); atualizaPausa(); });
    lb.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') mostra(idx + 1);
      if (e.key === 'ArrowLeft') mostra(idx - 1);
    });
    lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
    let x0 = null;
    lb.addEventListener('pointerdown', e => { x0 = e.clientX; });
    lb.addEventListener('pointerup', e => {
      if (x0 !== null && Math.abs(e.clientX - x0) > 50) mostra(idx + (e.clientX < x0 ? 1 : -1));
      x0 = null;
    });
    });
})();
