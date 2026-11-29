/* Timeline em frames: o scroll controla a animação (canvas) + placas de texto + barra de etapas */
(function () {
  var TOTAL = 1539, FPS = 24, PER = 8 * FPS;      // 8 etapas de 8s (192 frames cada)
  var N = 8;
  var section = document.getElementById('journey');
  var cv = document.getElementById('tlCv'), ctx = cv.getContext('2d');
  var items = Array.prototype.slice.call(document.querySelectorAll('#tlRail li'));
  var fill = document.getElementById('tlFill');
  var hint = document.getElementById('tlHint'), hintTxt = document.getElementById('tlHintTxt');
  var pin = section.querySelector('.tl-pin');
  var mobile = window.matchMedia('(width < 960px)');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  var imgs = new Array(TOTAL), loaded = 0, inflight = 0, cursor = 0;
  var pageReady = document.readyState === 'complete', near = false, running = false;
  var target = 0, shown = 0, lastDrawn = -1, activeStage = -1, started = false, ready = false;
  var scrollable = 0;

  function src(i) { return 'frames/f' + String(i + 1).padStart(4, '0') + '.webp'; }

  // Carrega frames: primeiro os que estão perto de onde o scroll está, depois o resto em ordem
  function next() {
    var step = mobile.matches ? 4 : 1;
    var t = Math.round(target / step) * step;
    for (var k = 0; k < 90; k += step) {
      if (t + k < TOTAL && !imgs[t + k]) return t + k;
      if (t - k >= 0 && !imgs[t - k]) return t - k;
    }
    while (cursor < TOTAL && imgs[cursor]) cursor += step;
    if (cursor < TOTAL) return cursor;
    return imgs[TOTAL - 1] ? -1 : TOTAL - 1;
  }
  function pump() {
    if (!pageReady || (mobile.matches && !near)) return;
    while (inflight < (mobile.matches ? 4 : 8)) {
      var i = next(); if (i < 0) return;
      var im = new Image(); imgs[i] = im; inflight++;
      im.onload = im.onerror = (function (im) { return function () {
        inflight--; im.ok = !!im.naturalWidth; loaded++;
        if (!ready && loaded >= (mobile.matches ? 24 : 96)) { ready = true; hintTxt.textContent = 'Role para começar'; }
        pump(); dirty = true;
      }; })(im);
      im.src = src(i);
    }
  }

  function measureScroll() {
    scrollable = Math.max(1, section.offsetHeight - (mobile.matches ? pin.offsetHeight : window.innerHeight));
  }

  function size() {
    var r = { width: cv.clientWidth, height: cv.clientHeight }, d = Math.min(window.devicePixelRatio || 1, mobile.matches ? 1.5 : 2);
    cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
    measureScroll();
    lastDrawn = -1; dirty = true; fitSigns();
  }

  // desenha o frame mais próximo já carregado (para trás, e se não houver, para frente)
  function draw(f) {
    var i = f, im = null;
    for (var k = 0; k < 400; k++) {
      if (imgs[f - k] && imgs[f - k].ok) i = f - k;
      else if (imgs[f + k] && imgs[f + k].ok) i = f + k;
      else continue;
      im = imgs[i]; break;
    }
    if (!im || i === lastDrawn) return;
    var W = cv.width, H = cv.height, s = H / im.naturalHeight, w = im.naturalWidth * s;
    ctx.fillStyle = '#08041c'; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(im, (W - w) / 2, 0, w, H);
    lastDrawn = i;
  }


  // ===== Placas: texto preso à placa do personagem =====
  var STAGES = [{"a":54,"b":141,"r":[[0.399,0.2659,0.5596,0.4059],[0.3984,0.2685,0.5616,0.409],[0.3984,0.2721,0.5642,0.4131],[0.399,0.2762,0.5668,0.4167],[0.4008,0.2788,0.5686,0.4192],[0.4016,0.2798,0.5697,0.4208],[0.4019,0.2798,0.5703,0.4203],[0.4019,0.2788,0.5697,0.4192],[0.4008,0.2778,0.5692,0.4182],[0.3999,0.2778,0.5686,0.4172],[0.3993,0.2778,0.568,0.4167],[0.3987,0.2778,0.5677,0.4167],[0.3984,0.2778,0.5677,0.4167],[0.3984,0.2778,0.5677,0.4167],[0.3984,0.2767,0.5677,0.4167],[0.399,0.2757,0.5677,0.4167],[0.3996,0.2747,0.5677,0.4167],[0.4002,0.2737,0.5677,0.4167],[0.4008,0.2731,0.5677,0.4167],[0.401,0.2731,0.5677,0.4167],[0.401,0.2731,0.5677,0.4167],[0.401,0.2731,0.5677,0.4167],[0.4008,0.2742,0.5677,0.4167],[0.4005,0.2752,0.5677,0.4167],[0.4005,0.2762,0.5677,0.4167],[0.4002,0.2773,0.5677,0.4167],[0.3999,0.2778,0.5677,0.4167],[0.3996,0.2773,0.5677,0.4167],[0.3993,0.2773,0.5677,0.4167],[0.3987,0.2773,0.5677,0.4167],[0.3987,0.2773,0.5677,0.4167],[0.3987,0.2773,0.5677,0.4167],[0.3984,0.2778,0.5677,0.4167],[0.3984,0.2778,0.5677,0.4167],[0.3984,0.2778,0.5677,0.4167],[0.3984,0.2778,0.5677,0.4167],[0.3984,0.2778,0.5677,0.4167],[0.3984,0.2778,0.5677,0.4167],[0.3984,0.2778,0.5677,0.4167],[0.3981,0.2778,0.5671,0.4167],[0.3973,0.2778,0.5657,0.4167],[0.395,0.2778,0.5631,0.4167],[0.3909,0.2778,0.559,0.4167],[0.3869,0.2778,0.5553,0.4167]],"c":["2020 — 2026","De 2020 até aqui","O laboratório não começou com um plano de pesquisa formal. Começou com uma impressora 3D, uma pandemia e cinco estudantes dispostos a levar um projeto até o fim."]},{"a":248,"b":338,"r":[[0.3921,0.3426,0.5773,0.5057],[0.397,0.3426,0.5816,0.5057],[0.4028,0.3426,0.5868,0.5067],[0.4089,0.3426,0.5923,0.5077],[0.4132,0.3426,0.5955,0.5072],[0.4149,0.3421,0.5966,0.5067],[0.4146,0.3416,0.5966,0.5062],[0.4138,0.3416,0.5958,0.5051],[0.412,0.3416,0.5946,0.5046],[0.4106,0.3416,0.5935,0.5051],[0.4091,0.3426,0.5929,0.5062],[0.408,0.3426,0.592,0.5072],[0.4071,0.3426,0.5914,0.5082],[0.4065,0.3426,0.5911,0.5093],[0.4062,0.3426,0.5909,0.5093],[0.4062,0.3426,0.5906,0.5087],[0.4062,0.3426,0.5906,0.5077],[0.4062,0.3426,0.5906,0.5067],[0.4062,0.3426,0.5906,0.5057],[0.4062,0.3426,0.5911,0.5046],[0.4062,0.3426,0.5911,0.5046],[0.4062,0.3426,0.5911,0.5046],[0.4065,0.3426,0.5911,0.5046],[0.4071,0.3426,0.5911,0.5046],[0.4077,0.3426,0.5911,0.5046],[0.4083,0.3426,0.5911,0.5046],[0.4089,0.3426,0.5911,0.5046],[0.4089,0.3426,0.5911,0.5046],[0.4089,0.3426,0.5911,0.5046],[0.4089,0.3426,0.5911,0.5046],[0.4089,0.3426,0.5911,0.5046],[0.4089,0.3426,0.5911,0.5046],[0.4089,0.3426,0.5911,0.5046],[0.4086,0.3426,0.5911,0.5046],[0.4086,0.3426,0.5911,0.5046],[0.4083,0.3426,0.5911,0.5046],[0.4077,0.3426,0.5911,0.5046],[0.4077,0.3426,0.5911,0.5046],[0.408,0.3416,0.5911,0.5046],[0.408,0.3405,0.5917,0.5046],[0.4091,0.3395,0.5929,0.5046],[0.41,0.3385,0.594,0.5046],[0.4097,0.338,0.5949,0.5046],[0.4074,0.338,0.5932,0.5036],[0.4042,0.338,0.59,0.5026],[0.4008,0.338,0.5865,0.5015]],"c":["2020","Nasceu na pandemia","Cinco estudantes imprimem 100 protetores faciais em 3D para a rede de saúde de Maranguape."]},{"a":440,"b":535,"r":[[0.3652,0.3539,0.5839,0.519],[0.3695,0.3539,0.5885,0.519],[0.3741,0.3539,0.5935,0.519],[0.3788,0.3534,0.5978,0.519],[0.3817,0.3524,0.6001,0.5185],[0.3828,0.3519,0.601,0.5185],[0.3828,0.3519,0.6013,0.5185],[0.3822,0.3519,0.6007,0.5185],[0.3817,0.3519,0.6001,0.5185],[0.3811,0.3519,0.5995,0.5185],[0.3805,0.3519,0.599,0.5185],[0.3802,0.3519,0.599,0.5185],[0.3802,0.3519,0.599,0.5185],[0.3802,0.3519,0.599,0.5185],[0.3802,0.3519,0.5984,0.5185],[0.3802,0.3519,0.5978,0.5185],[0.3802,0.3519,0.5972,0.5185],[0.3802,0.3519,0.5966,0.5185],[0.3802,0.3519,0.5964,0.5185],[0.3802,0.3519,0.5969,0.5185],[0.3802,0.3519,0.5975,0.5185],[0.3802,0.3519,0.5981,0.5185],[0.3802,0.3519,0.5987,0.5185],[0.3802,0.3519,0.599,0.5185],[0.3802,0.3519,0.599,0.5185],[0.3802,0.3519,0.599,0.5185],[0.3802,0.3519,0.599,0.5185],[0.3802,0.3519,0.599,0.5185],[0.3802,0.3519,0.599,0.5185],[0.3802,0.3519,0.599,0.5185],[0.3802,0.3519,0.599,0.5185],[0.3802,0.3519,0.599,0.5185],[0.3802,0.3519,0.599,0.5185],[0.3802,0.3519,0.599,0.5185],[0.3802,0.3519,0.599,0.5185],[0.3802,0.3519,0.599,0.5185],[0.3802,0.3519,0.599,0.5185],[0.3802,0.3519,0.599,0.5185],[0.3802,0.3519,0.599,0.5185],[0.3802,0.3519,0.599,0.5185],[0.3802,0.3519,0.599,0.5185],[0.3802,0.3519,0.599,0.5185],[0.3802,0.3519,0.599,0.5185],[0.3805,0.3519,0.5992,0.5185],[0.3814,0.3534,0.6004,0.5195],[0.3811,0.357,0.6004,0.5231],[0.3782,0.3621,0.5975,0.5273],[0.3753,0.3673,0.5946,0.5314]],"c":["2021","Pausa e retomada","Atividades presenciais suspensas de fevereiro a abril; em novembro o laboratório volta com nova turma."]},{"a":628,"b":728,"r":[[0.384,0.3251,0.5729,0.4856],[0.3802,0.321,0.572,0.4815],[0.3776,0.3179,0.5723,0.4784],[0.3773,0.3158,0.5741,0.4769],[0.3811,0.3169,0.5781,0.4774],[0.3857,0.3194,0.5825,0.4799],[0.3892,0.3215,0.5854,0.4815],[0.3909,0.322,0.5868,0.482],[0.3906,0.3215,0.5871,0.482],[0.3895,0.3205,0.5859,0.4805],[0.3877,0.3194,0.5848,0.4794],[0.3866,0.3194,0.5842,0.4784],[0.386,0.3194,0.583,0.4774],[0.3851,0.3194,0.5822,0.4769],[0.3848,0.3194,0.5816,0.4769],[0.3843,0.3194,0.581,0.4769],[0.3837,0.3194,0.5807,0.4769],[0.3831,0.3194,0.5807,0.4769],[0.3831,0.3194,0.5807,0.4769],[0.3828,0.3194,0.5807,0.4769],[0.3828,0.3194,0.5807,0.4769],[0.3831,0.3194,0.5807,0.4769],[0.3834,0.3194,0.5807,0.4769],[0.3837,0.3194,0.5807,0.4769],[0.3843,0.3194,0.5807,0.4769],[0.3848,0.3194,0.5807,0.4774],[0.3848,0.3194,0.5807,0.4784],[0.3854,0.3194,0.5807,0.4794],[0.3854,0.3194,0.5807,0.4805],[0.3854,0.3194,0.5807,0.4815],[0.3854,0.3194,0.5807,0.4815],[0.3851,0.3194,0.5807,0.4815],[0.3851,0.3194,0.5807,0.4815],[0.3845,0.3194,0.5807,0.4815],[0.384,0.3194,0.5807,0.4815],[0.3834,0.3194,0.5807,0.4815],[0.3831,0.3194,0.5807,0.4815],[0.3828,0.3194,0.5807,0.4815],[0.3828,0.3194,0.5807,0.4815],[0.3828,0.3194,0.5807,0.4815],[0.3828,0.3194,0.5807,0.4815],[0.3831,0.3194,0.5807,0.4815],[0.3837,0.3194,0.5807,0.4815],[0.3843,0.3194,0.5807,0.4815],[0.3848,0.3194,0.581,0.4815],[0.3854,0.3194,0.5816,0.4815],[0.386,0.3194,0.5828,0.4815],[0.3863,0.3205,0.5836,0.482],[0.384,0.322,0.5816,0.483],[0.3805,0.3241,0.5775,0.4841],[0.3767,0.3261,0.5732,0.4851]],"c":["2023","A safra que consolidou","Sete projetos de PIBIC Jr em paralelo, como Vamos Merendar?, SiRaL, InfoMarket e Capistrano."]},{"a":820,"b":919,"r":[[0.39,0.3009,0.5666,0.4424],[0.3898,0.304,0.5686,0.4444],[0.3915,0.3071,0.5718,0.447],[0.3953,0.3097,0.5755,0.4501],[0.401,0.3102,0.5796,0.4506],[0.406,0.3102,0.5828,0.4516],[0.4094,0.3102,0.5848,0.4527],[0.4103,0.3102,0.5851,0.4527],[0.41,0.3102,0.5848,0.4532],[0.4094,0.3102,0.5842,0.4537],[0.4091,0.3102,0.5836,0.4537],[0.4089,0.3102,0.5833,0.4537],[0.4089,0.3102,0.5833,0.4537],[0.4083,0.3102,0.5833,0.4537],[0.4077,0.3102,0.5833,0.4537],[0.4071,0.3102,0.5833,0.4537],[0.4065,0.3102,0.5833,0.4537],[0.4062,0.3102,0.5833,0.4537],[0.4062,0.3102,0.5833,0.4537],[0.4062,0.3102,0.5833,0.4537],[0.4062,0.3102,0.5833,0.4537],[0.4062,0.3102,0.5833,0.4537],[0.4062,0.3102,0.5833,0.4537],[0.4062,0.3102,0.5833,0.4537],[0.4062,0.3102,0.5833,0.4537],[0.4062,0.3102,0.5833,0.4537],[0.4062,0.3102,0.5833,0.4537],[0.4062,0.3102,0.5833,0.4537],[0.4062,0.3102,0.5833,0.4537],[0.4062,0.3102,0.5833,0.4537],[0.4062,0.3102,0.5833,0.4537],[0.4062,0.3102,0.5833,0.4537],[0.4062,0.3102,0.5833,0.4537],[0.4062,0.3102,0.5833,0.4537],[0.4062,0.3102,0.5833,0.4537],[0.4062,0.3102,0.5833,0.4537],[0.4062,0.3102,0.5833,0.4537],[0.4062,0.3102,0.5833,0.4537],[0.4062,0.3102,0.5833,0.4537],[0.4062,0.3102,0.5833,0.4537],[0.4062,0.3102,0.5833,0.4537],[0.4062,0.3102,0.5833,0.4537],[0.4062,0.3102,0.5833,0.4537],[0.4062,0.3102,0.5833,0.4537],[0.4062,0.3102,0.5833,0.4537],[0.4062,0.3102,0.5833,0.4537],[0.406,0.3107,0.5833,0.4537],[0.4042,0.3117,0.583,0.4537],[0.4002,0.3128,0.5807,0.4537],[0.3961,0.3138,0.5784,0.4537]],"c":["2023","Fora dos muros","Semifinal do Desafio Liga Jovem, ENICIT 2023 e classificação para a FEBRACE 2023–24."]},{"a":1012,"b":1106,"r":[[0.4144,0.2968,0.5923,0.4583],[0.4103,0.2984,0.5885,0.4594],[0.4057,0.3009,0.5845,0.4614],[0.4016,0.304,0.5804,0.4645],[0.3996,0.3071,0.5778,0.4676],[0.3981,0.3102,0.5758,0.4702],[0.3973,0.3117,0.5747,0.4717],[0.3967,0.3117,0.5735,0.4712],[0.3955,0.3117,0.5723,0.4702],[0.3947,0.3112,0.5715,0.4691],[0.3941,0.3102,0.5709,0.4681],[0.3935,0.3102,0.5706,0.4676],[0.3938,0.3102,0.5712,0.4676],[0.3944,0.3102,0.5718,0.4676],[0.395,0.3102,0.5723,0.4676],[0.3955,0.3102,0.5732,0.4676],[0.3964,0.3102,0.5738,0.4676],[0.397,0.3102,0.5744,0.4676],[0.3976,0.3102,0.5749,0.4676],[0.3981,0.3102,0.5761,0.4676],[0.3984,0.3102,0.5767,0.4676],[0.3987,0.3102,0.5773,0.4681],[0.3993,0.3102,0.5778,0.4691],[0.3999,0.3102,0.5781,0.4702],[0.4005,0.3102,0.5781,0.4712],[0.401,0.3102,0.5781,0.4722],[0.401,0.3102,0.5781,0.4722],[0.401,0.3102,0.5781,0.4722],[0.401,0.3102,0.5781,0.4722],[0.401,0.3102,0.5781,0.4722],[0.401,0.3102,0.5781,0.4722],[0.401,0.3102,0.5781,0.4722],[0.401,0.3102,0.5781,0.4722],[0.401,0.3102,0.5781,0.4722],[0.4008,0.3102,0.5781,0.4722],[0.4002,0.3102,0.5781,0.4722],[0.3996,0.3102,0.5778,0.4722],[0.399,0.3102,0.5773,0.4722],[0.3984,0.3102,0.5767,0.4722],[0.3984,0.3102,0.5761,0.4722],[0.3984,0.3102,0.5755,0.4722],[0.3984,0.3102,0.5755,0.4722],[0.3981,0.3102,0.5755,0.4717],[0.3976,0.3102,0.5752,0.4707],[0.3961,0.3102,0.5741,0.4697],[0.3927,0.3102,0.5712,0.4686],[0.3886,0.3102,0.5677,0.4676],[0.3851,0.3102,0.5642,0.4676]],"c":["2024","Registro e projeção","A experiência do laboratório vai ao Computer on the Beach; segunda edição do Power4Girls."]},{"a":1210,"b":1308,"r":[[0.3652,0.3122,0.5906,0.4907],[0.3701,0.3133,0.594,0.4907],[0.3756,0.3143,0.5978,0.4907],[0.3805,0.3148,0.6013,0.4907],[0.3825,0.3148,0.6027,0.4907],[0.3834,0.3148,0.603,0.4907],[0.3831,0.3148,0.603,0.4907],[0.3819,0.3148,0.6024,0.4907],[0.3814,0.3148,0.6019,0.4907],[0.3802,0.3148,0.601,0.4907],[0.3791,0.3148,0.6004,0.4907],[0.3785,0.3148,0.5998,0.4907],[0.3779,0.3148,0.5992,0.4907],[0.3776,0.3148,0.599,0.4907],[0.3776,0.3148,0.599,0.4907],[0.3776,0.3148,0.599,0.4907],[0.3776,0.3148,0.599,0.4907],[0.3776,0.3148,0.599,0.4907],[0.3776,0.3148,0.599,0.4907],[0.3776,0.3148,0.599,0.4907],[0.3776,0.3148,0.599,0.4907],[0.3776,0.3148,0.599,0.4907],[0.3776,0.3148,0.599,0.4907],[0.3776,0.3148,0.599,0.4907],[0.3776,0.3148,0.599,0.4907],[0.3776,0.3148,0.599,0.4907],[0.3776,0.3148,0.599,0.4907],[0.3776,0.3148,0.599,0.4907],[0.3776,0.3148,0.599,0.4907],[0.3776,0.3148,0.599,0.4907],[0.3776,0.3148,0.599,0.4907],[0.3776,0.3148,0.599,0.4907],[0.3776,0.3148,0.599,0.4907],[0.3776,0.3148,0.599,0.4907],[0.3776,0.3148,0.599,0.4907],[0.3776,0.3148,0.599,0.4907],[0.3776,0.3148,0.599,0.4907],[0.3776,0.3148,0.599,0.4907],[0.3776,0.3148,0.599,0.4907],[0.3776,0.3148,0.599,0.4907],[0.3776,0.3148,0.599,0.4907],[0.3776,0.3148,0.599,0.4907],[0.3779,0.3148,0.5992,0.4907],[0.3785,0.3148,0.6001,0.4907],[0.3802,0.3148,0.6021,0.4913],[0.3819,0.3158,0.6053,0.4923],[0.3819,0.3169,0.6076,0.4938],[0.3773,0.3179,0.6056,0.4959],[0.3712,0.3189,0.6013,0.4979],[0.364,0.3194,0.5958,0.499]],"c":["2025","Sala, desfile e ENICIT","Quase 190 visitantes no Universo IFCE, primeiro desfile no 7 de Setembro e ENICIT 2025 no campus."]},{"a":1400,"b":1497,"r":[[0.3863,0.2814,0.5616,0.4218],[0.3889,0.285,0.5668,0.4259],[0.3927,0.2891,0.5732,0.4311],[0.3973,0.2932,0.5799,0.4357],[0.4022,0.2953,0.5845,0.4383],[0.4057,0.2963,0.5874,0.4393],[0.4068,0.2963,0.588,0.4388],[0.4063,0.2963,0.5877,0.4378],[0.4045,0.2953,0.5865,0.4367],[0.4022,0.2942,0.5848,0.4357],[0.3999,0.2932,0.583,0.4352],[0.3981,0.2922,0.5819,0.4352],[0.3973,0.2917,0.581,0.4352],[0.3973,0.2917,0.5807,0.4352],[0.3973,0.2917,0.5807,0.4352],[0.3979,0.2917,0.5807,0.4352],[0.3984,0.2917,0.5807,0.4352],[0.3984,0.2917,0.5807,0.4352],[0.3984,0.2917,0.5807,0.4352],[0.3984,0.2917,0.5807,0.4352],[0.3984,0.2917,0.5807,0.4352],[0.3984,0.2917,0.5807,0.4352],[0.3984,0.2917,0.5807,0.4352],[0.3984,0.2917,0.5807,0.4352],[0.3984,0.2917,0.5807,0.4352],[0.3984,0.2917,0.5807,0.4352],[0.3984,0.2917,0.5807,0.4352],[0.3984,0.2917,0.5813,0.4352],[0.3984,0.2917,0.5819,0.4352],[0.3984,0.2917,0.5822,0.4352],[0.3984,0.2917,0.5828,0.4352],[0.3984,0.2917,0.583,0.4352],[0.3984,0.2917,0.583,0.4352],[0.3984,0.2917,0.583,0.4352],[0.3984,0.2917,0.5833,0.4352],[0.3984,0.2922,0.583,0.4352],[0.3984,0.2932,0.583,0.4352],[0.3984,0.2942,0.583,0.4352],[0.3984,0.2953,0.583,0.4352],[0.3984,0.2963,0.5833,0.4362],[0.3984,0.2963,0.5833,0.4372],[0.3984,0.2963,0.5833,0.4383],[0.3984,0.2963,0.5833,0.4393],[0.3984,0.2963,0.5833,0.4398],[0.3984,0.2963,0.583,0.4393],[0.3979,0.2958,0.5825,0.4383],[0.3964,0.2948,0.5804,0.4372],[0.3935,0.2937,0.5775,0.4362],[0.3906,0.2927,0.5749,0.4352]],"c":["2026","O ciclo atual","Sete frentes de set/2025 a ago/2026, com apoio de CNPq e FUNCAP."]}];
  var panel = document.getElementById('tlPanel'), zoom = document.getElementById('tlZoom');
  var ZMAX = 1.55, signs = [], captions = [];
  var caption = document.createElement('div');
  caption.className = 'tl-caption';
  hint.before(caption);
  STAGES.forEach(function (S, k) {
    var el = document.createElement('div'); el.className = 'tl-sign';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="tl-in"><span class="tl-tag"></span><span class="tl-h"></span><span class="tl-p"></span></div>';
    el.querySelector('.tl-tag').textContent = S.c[0]; el.querySelector('.tl-h').textContent = S.c[1]; el.querySelector('.tl-p').textContent = S.c[2];
    panel.appendChild(el); signs.push(el);
    var card = document.createElement('div');
    ['small', 'h3', 'p'].forEach(function (tag, i) {
      var field = document.createElement(tag);
      field.textContent = S.c[i];
      card.appendChild(field);
    });
    caption.appendChild(card); captions.push(card);
    var m = [0,0,0,0], n = S.r.length;
    for (var i = 0; i < n; i++) for (var j = 0; j < 4; j++) m[j] += S.r[i][j] / n;
    S.m = m;
  });
  function sm(x) { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }
  function rectAt(S, f) {
    var q = (f - S.a) / 2, i = Math.max(0, Math.min(S.r.length - 1, Math.floor(q))), j = Math.min(S.r.length - 1, i + 1), u = Math.min(1, Math.max(0, q - i)), o = [];
    for (var c = 0; c < 4; c++) o.push(S.r[i][c] * (1 - u) + S.r[j][c] * u);
    return o;
  }
  // ajusta o tamanho da fonte para o texto caber dentro da placa
  function fitSigns() {
    var ph = panel.clientHeight, pw = panel.clientWidth;
    STAGES.forEach(function (S, k) {
      var el = signs[k], m = S.m, inn = el.firstChild;
      el.style.width = ((m[2] - m[0]) * 100) + '%'; el.style.height = ((m[3] - m[1]) * 100) + '%';
      el.style.visibility = 'hidden'; el.classList.add('on'); el.style.setProperty('--t', 1);
      var lo = 3, hi = 40, mid;
      for (var it = 0; it < 12; it++) {
        mid = (lo + hi) / 2; inn.style.setProperty('--fs', mid + 'px');
        if (inn.scrollHeight <= inn.clientHeight + 0.5 && inn.scrollWidth <= inn.clientWidth + 0.5) lo = mid; else hi = mid;
      }
      inn.style.setProperty('--fs', lo + 'px');
      el.classList.remove('on'); el.style.visibility = ''; el.style.removeProperty('--t');
    });
  }
  function updateSigns(f) {
    var act = -1, t = 0, z = 0, S, k;
    for (k = 0; k < STAGES.length; k++) { S = STAGES[k]; if (f >= S.a - 30 && f <= S.b + 30) { act = k; break; } }
    for (k = 0; k < signs.length; k++) signs[k].classList.toggle('on', k === act);
    if (act < 0) { zoom.style.transform = ''; return; }
    S = STAGES[act];
    z = sm((f - S.a + 24) / 24) * (1 - sm((f - S.b - 6) / 24));            // aproximação suave da câmera
    t = sm((f - S.a) / 14) * (1 - sm((f - S.b + 12) / 14));                  // texto aparece/some junto com a placa
    var r = rectAt(S, Math.min(S.b, Math.max(S.a, f))), el = signs[act];
    el.style.left = (r[0] * 100) + '%'; el.style.top = (r[1] * 100) + '%';
    el.style.setProperty('--t', t.toFixed(3));
    var sw = zoom.clientWidth, sh = zoom.clientHeight, pwid = panel.clientWidth;
    var ox = sw / 2 + ((r[0] + r[2]) / 2 - 0.5) * pwid;
    zoom.style.transformOrigin = ox + 'px ' + (sh * 0.08) + 'px';
    var maxZoom = mobile.matches ? 1.24 : ZMAX;
    zoom.style.transform = z > 0.001 ? 'scale(' + (1 + (maxZoom - 1) * z).toFixed(4) + ')' : '';
  }

  function updateRail(f) {
    var st = Math.min(N - 1, Math.floor(f / PER));
    var float = f / PER - 0.5;                                   // 0 = etapa 1 "parada com a placa"
    var p = Math.min(1, Math.max(0, float / (N - 1)));
    fill.style.width = 'calc((100% - 100% / 8) * ' + p + ')';
    if (st !== activeStage) {
      activeStage = st;
      items.forEach(function (li, k) {
        li.classList.toggle('on', k === st); li.classList.toggle('done', k < st);
        var button = li.querySelector('button');
        if (k === st) button.setAttribute('aria-current', 'step');
        else button.removeAttribute('aria-current');
      });
      captions.forEach(function (card, k) { card.classList.toggle('on', k === st); });
    }
  }

  var dirty = true;
  function readScroll() {
    var distance = -section.getBoundingClientRect().top;
    var p = Math.min(1, Math.max(0, distance / scrollable));
    target = p * (TOTAL - 1);
    if (!started && distance > 4) { started = true; hint.classList.add('tl-gone'); }
  }

  function loop() {
    if (!near) { running = false; return; }
    readScroll();
    pump();
    var diff = target - shown;
    if (Math.abs(diff) > 0.05 && !(mobile.matches && reduced.matches)) {
      shown += diff * (mobile.matches ? 0.18 : 0.09); dirty = true;
    }
    else if (shown !== target) { shown = target; dirty = true; }
    if (dirty) {
      dirty = false;
      var f = Math.round(shown);
      draw(f); updateRail(shown); updateSigns(f);
    }
    requestAnimationFrame(loop);
  }

  // clicar numa etapa leva o scroll até o ponto em que a pessoa já parou com a placa
  items.forEach(function (li, i) {
    li.querySelector('button').addEventListener('click', function () {
      var f = i * PER + 4 * FPS;
      var y = section.getBoundingClientRect().top + window.scrollY + (f / (TOTAL - 1)) * scrollable;
      window.scrollTo({ top: y, behavior: reduced.matches ? 'auto' : 'smooth' });
    });
  });

  var lastW = window.innerWidth;
  mobile.addEventListener('change', function () { cursor = 0; pump(); });
  window.addEventListener('resize', function () {
    if (mobile.matches || window.innerWidth !== lastW) { lastW = window.innerWidth; size(); }
    else { measureScroll(); dirty = true; }
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () {
    fitSigns();
    if (mobile.matches) measureScroll();
    dirty = true;
  });
  size();
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      near = es[0].isIntersecting;
      if (near && !running) { running = true; dirty = true; requestAnimationFrame(loop); }
    }, { rootMargin: '30% 0px' }).observe(section);
  } else { near = true; running = true; requestAnimationFrame(loop); }
  if (pageReady) pump();
  else window.addEventListener('load', function () { pageReady = true; pump(); });
})();
