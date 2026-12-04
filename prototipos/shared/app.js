(function () {
  const SR = window.SR;
  const V = window.VARIANT || { id: 'a' };
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- fechas ----------
  const D = s => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
  const iso = d => d.toISOString().slice(0, 10);
  const add = (s, n) => { const d = D(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
  const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const MES3 = MES.map(m => m.slice(0, 3));
  const DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const DIA3 = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  const dd = s => D(s).getUTCDate();
  const mm = s => D(s).getUTCMonth();
  const dias = (a, b) => { const out = []; for (let s = a; s <= b; s = add(s, 1)) out.push(s); return out; };
  const fmtRango = (a, b) => {
    if (a === b) return `${dd(a)} ${MES3[mm(a)]}`;
    if (mm(a) === mm(b)) return `${dd(a)}–${dd(b)} ${MES3[mm(a)]}`;
    return `${dd(a)} ${MES3[mm(a)]} – ${dd(b)} ${MES3[mm(b)]}`;
  };
  const fmtLargo = s => `${DIA[D(s).getUTCDay()]} ${dd(s)} de ${MES[mm(s)]}`;
  const ndias = (a, b) => dias(a, b).length;
  console.assert(ndias('2027-01-15', '2027-01-17') === 3, 'ndias');
  console.assert(fmtRango('2026-12-30', '2027-01-02') === '30 dic – 2 ene', 'fmtRango');

  const casa = id => SR.casas.find(c => c.id === id);
  const ocupacion = id => {
    const m = {};
    SR.reservas.filter(r => r.casa === id).forEach(r => dias(r.desde, r.hasta).forEach(d => { m[d] = r; }));
    return m;
  };
  const libre = (id, a, b) => { const o = ocupacion(id); return dias(a, b).every(d => !o[d]); };
  console.assert(!libre('molinoviejo', '2026-12-10', '2026-12-11') && libre('molinoviejo', '2026-12-14', '2026-12-16'), 'libre');

  // ---------- iconos ----------
  const ico = {
    cal: '<path d="M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/>',
    casa: '<path d="M3 11l9-7 9 7M5 10v10h5v-6h4v6h5V10"/>',
    libro: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h7"/>',
    llave: '<path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z"/>',
    izq: '<path d="M15 5l-7 7 7 7"/>', der: '<path d="M9 5l7 7-7 7"/>',
    pdf: '<path d="M6 3h8l4 4v14H6zM14 3v4h4"/>', video: '<path d="M4 6h11v12H4zM15 10l5-3v10l-5-3"/>',
    web: '<path d="M10 14a4 4 0 0 0 5.6 0l3-3a4 4 0 0 0-5.6-5.6l-1 1M14 10a4 4 0 0 0-5.6 0l-3 3a4 4 0 0 0 5.6 5.6l1-1"/>',
    lista: '<path d="M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1"/>',
    buscar: '<path d="M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM20 20l-4-4"/>',
    ok: '<path d="M5 12l5 5L20 7"/>', ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>',
    correo: '<path d="M3 6h18v12H3zM3 7l9 6 9-6"/>'
  };
  const icon = (k, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ico[k]}</svg>`;
  const pez = `<svg class="pez" viewBox="0 0 40 24" aria-hidden="true"><path d="M3 4.5C12 20 28 22 37 12 28 2 12 4 3 19.5"/><circle cx="30.5" cy="10.2" r="1.5"/></svg>`;

  // ---------- shell ----------
  const tabs = [
    ['calendario', 'Calendario', 'cal'],
    ['casas', 'Casas', 'casa'],
    ['recursos', 'Recursos', 'libro'],
    ['panel', 'Panel', 'llave']
  ];
  document.getElementById('app').innerHTML = `
    <header class="top"><div class="top-in">
      <a class="marca" href="#calendario">${pez}<span>San Rafael MEF</span></a>
      <nav class="nav-top" aria-label="Secciones">${tabs.map(([h, t]) => `<a href="#${h}" data-tab="${h}">${t}</a>`).join('')}</nav>
    </div></header>
    <p class="aviso">Prototipo con datos de ejemplo. Casas, centros y fechas se sustituirán por los reales.</p>
    <main id="view" tabindex="-1"></main>
    <nav class="tabbar" aria-label="Secciones">${tabs.map(([h, t, i]) => `<a href="#${h}" data-tab="${h}">${icon(i)}<span>${t}</span></a>`).join('')}</nav>
    <div class="toast" id="toast" role="status" aria-live="polite" hidden></div>`;

  const toast = msg => { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 3800); };

  // ---------- calendario ----------
  function eventos() {
    const ev = SR.reservas.map(r => ({ ...r, kind: 'casa', titulo: r.tipo, sitio: casa(r.casa).nombre, c: casa(r.casa) }));
    SR.delegacion.forEach(d => {
      const c = SR.casas.find(x => x.nombre === d.lugar);
      ev.push({ ...d, kind: 'dlg', tipo: d.titulo, sitio: d.lugar, c, centro: 'Para ' + d.para.toLowerCase(), estado: 'dlg' });
    });
    return ev.filter(e => e.hasta >= SR.hoy).sort((a, b) => a.desde.localeCompare(b.desde));
  }
  let filtroCal = 'todo';

  function chip(c) {
    if (!c) return `<span class="linea linea-sr" aria-hidden="true">SR</span>`;
    return `<span class="linea" style="--c:${c.color}" aria-hidden="true">${c.code}</span>`;
  }
  function estadoTag(e) {
    if (e.estado === 'pendiente') return `<span class="tag tag-pend">Pendiente</span>`;
    if (e.kind === 'dlg') return `<span class="tag tag-dlg">Delegación</span>`;
    return '';
  }
  function filaEvento(e) {
    const fecha = V.id === 'b'
      ? `<span class="sello-fecha" aria-hidden="true"><b>${e.desde === e.hasta ? dd(e.desde) : dd(e.desde) + '–' + dd(e.hasta)}</b><i>${MES3[mm(e.desde)]}</i></span>`
      : `<span class="ev-fecha"><b>${e.desde === e.hasta ? dd(e.desde) : dd(e.desde) + '–' + dd(e.hasta)}</b> <i>${mm(e.desde) === mm(e.hasta) ? MES3[mm(e.desde)] : MES3[mm(e.desde)] + '–' + MES3[mm(e.hasta)]}</i></span>`;
    const href = e.kind === 'casa' || (e.c && e.c.web) ? `#casa-${e.c.id}` : (e.c ? `#casa-${e.c.id}` : '');
    return `<li class="ev ev-${e.kind} ${e.estado === 'pendiente' ? 'is-pend' : ''}">
      ${fecha}
      <span class="ev-cuerpo">
        <span class="ev-tit">${esc(e.titulo)}</span>
        <span class="ev-meta">${chip(e.c)} ${href ? `<a href="${href}">${esc(e.sitio)}</a>` : esc(e.sitio)} · ${esc(e.centro)}</span>
      </span>
      ${estadoTag(e)}
      <span class="sr-only">${fmtLargo(e.desde)}${e.desde !== e.hasta ? ' a ' + fmtLargo(e.hasta) : ''}</span>
    </li>`;
  }
  function vistaCalendario() {
    let ev = eventos();
    if (filtroCal === 'dlg') ev = ev.filter(e => e.kind === 'dlg');
    else if (filtroCal !== 'todo') ev = ev.filter(e => e.c && e.c.id === filtroCal);
    const meses = {};
    ev.forEach(e => { const k = e.desde.slice(0, 7); (meses[k] = meses[k] || []).push(e); });
    const opciones = [['todo', 'Todo'], ['dlg', 'Delegación'], ...SR.casas.filter(c => c.web || eventos().some(e => e.c === c)).map(c => [c.id, c.nombre])];
    const lista = Object.keys(meses).length
      ? Object.entries(meses).map(([k, es]) => `<section class="mes"><h2 class="mes-tit">${MES[+k.slice(5) - 1]} ${k.slice(0, 4)}</h2><ul class="evs">${es.map(filaEvento).join('')}</ul></section>`).join('')
      : `<p class="vacio">No hay actividades próximas con este filtro.</p>`;
    return `<div class="cab"><h1>Calendario de actividades</h1><p class="sub">Próximas actividades en las casas y las que organiza la delegación.</p></div>
      <div class="chips" role="group" aria-label="Filtrar">${opciones.map(([v, t]) => `<button type="button" class="chip" aria-pressed="${filtroCal === v}" data-fcal="${v}">${esc(t)}</button>`).join('')}</div>
      <div class="cal-layout"><div class="cal-lista ${V.id === 'c' ? 'tablero' : ''}">${lista}</div>
      <aside class="cal-aside" aria-labelledby="aside-tit"><h2 id="aside-tit" class="grupo">Casas dlmEf</h2><p class="nota">Mira su ocupación y solicítalas.</p>
      <ul class="casas">${SR.casas.filter(c => c.web).map(tarjetaCasa).join('')}</ul></aside></div>`;
  }

  // ---------- casas ----------
  const fCasas = { zona: '', plazas: 0, desde: '', hasta: '' };
  function tarjetaCasa(c) {
    const o = ocupacion(c.id);
    const prox = SR.reservas.filter(r => r.casa === c.id && r.hasta >= SR.hoy).sort((a, b) => a.desde.localeCompare(b.desde))[0];
    return `<li class="casa ${c.web ? '' : 'casa-ext'}">
      <a class="casa-link" href="#casa-${c.id}">
        <span class="casa-cab">${chip(c)}<span class="casa-nom">${esc(c.nombre)}</span></span>
        <span class="casa-meta">${esc(c.lugar)}, ${esc(c.zona)}${c.plazas ? ` · ${c.plazas} plazas` : ''}</span>
        <span class="casa-estado">${c.web
          ? (prox ? `Próxima ocupación: ${fmtRango(prox.desde, prox.hasta)}` : 'Sin ocupaciones próximas')
          : 'Se reserva en su web'}</span>
        ${c.web && V.id === 'a' ? tira(c, o) : ''}
      </a></li>`;
  }
  function vistaCasas() {
    const zonas = [...new Set(SR.casas.map(c => c.zona))].sort();
    const rango = fCasas.desde && fCasas.hasta && fCasas.hasta >= fCasas.desde;
    const pasa = c => (!fCasas.zona || c.zona === fCasas.zona) && (!fCasas.plazas || (c.plazas || 0) >= fCasas.plazas);
    const web = SR.casas.filter(c => c.web && pasa(c) && (!rango || libre(c.id, fCasas.desde, fCasas.hasta)));
    const ext = SR.casas.filter(c => !c.web && pasa(c) && !fCasas.plazas);
    return `<div class="cab"><h1>Casas</h1><p class="sub">Las casas dlmEf se solicitan desde aquí. El resto, en su propia web.</p></div>
      <form class="filtros" id="fcasas" aria-label="Buscar casa">
        <label class="campo"><span>Zona</span><select id="f-zona"><option value="">Todas</option>${zonas.map(z => `<option ${z === fCasas.zona ? 'selected' : ''}>${z}</option>`).join('')}</select></label>
        <label class="campo"><span>Plazas</span><select id="f-plazas">${[[0, 'Cualquiera'], [25, '25 o más'], [40, '40 o más']].map(([v, t]) => `<option value="${v}" ${+v === +fCasas.plazas ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="campo"><span>Libre desde</span><input type="date" id="f-desde" min="${SR.hoy}" value="${fCasas.desde}"></label>
        <label class="campo"><span>hasta</span><input type="date" id="f-hasta" min="${fCasas.desde || SR.hoy}" value="${fCasas.hasta}"></label>
      </form>
      ${rango ? `<p class="resumen">${web.length === 1 ? '1 casa libre' : web.length + ' casas libres'} del ${fmtRango(fCasas.desde, fCasas.desde)} al ${fmtRango(fCasas.hasta, fCasas.hasta)}. <button type="button" class="enlace" id="f-limpiar">Quitar fechas</button></p>` : ''}
      <h2 class="grupo">Se solicitan por esta web</h2>
      ${web.length ? `<ul class="casas">${web.map(tarjetaCasa).join('')}</ul>` : `<p class="vacio">Ninguna casa dlmEf cumple estos filtros. Prueba con otras fechas o quita la zona.</p>`}
      <h2 class="grupo">Otras casas</h2>
      ${ext.length ? `<ul class="casas">${ext.map(tarjetaCasa).join('')}</ul>` : `<p class="vacio">No hay otras casas con estos filtros.</p>`}
      ${rango ? `<p class="nota">De las otras casas no conocemos la ocupación: consulta su web.</p>` : ''}`;
  }

  // tira de ocupación (firma de la propuesta A): un mes como línea de estaciones
  function tira(c, o, mes = SR.hoy.slice(0, 7)) {
    const [y, m] = mes.split('-').map(Number);
    const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
    let segs = '';
    for (let i = 1; i <= n; i++) {
      const s = `${mes}-${String(i).padStart(2, '0')}`;
      const r = o[s];
      segs += `<i class="${r ? (r.estado === 'pendiente' ? 'p' : 'x') : ''}" title="${dd(s)} ${MES3[m - 1]}"></i>`;
    }
    return `<span class="tira" style="--c:${c.color};--n:${n}" aria-label="Ocupación de ${MES[m - 1]}">${segs}</span><span class="tira-pie"><span>1 ${MES3[m - 1]}</span><span>${n} ${MES3[m - 1]}</span></span>`;
  }

  // ---------- mes (ocupación y selector) ----------
  function mesGrid(c, mes, sel) {
    const o = ocupacion(c.id);
    const [y, m] = mes.split('-').map(Number);
    const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const primero = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
    let celdas = '';
    for (let i = 0; i < primero; i++) celdas += '<span class="d d-vacio"></span>';
    for (let i = 1; i <= n; i++) {
      const s = `${mes}-${String(i).padStart(2, '0')}`;
      const r = o[s];
      const pasado = s < SR.hoy;
      const est = r ? (r.estado === 'pendiente' ? 'pend' : 'ocup') : (pasado ? 'pasado' : 'libre');
      const enSel = sel && sel.a && (s === sel.a || (sel.b && s >= sel.a && s <= sel.b));
      const ext = sel && sel.a && (s === sel.a || s === sel.b);
      const etiqueta = `${fmtLargo(s)}: ${r ? (r.estado === 'pendiente' ? 'pendiente de confirmar' : 'ocupado') + ' (' + r.tipo + ', ' + r.centro + ')' : pasado ? 'pasado' : 'libre'}`;
      celdas += sel
        ? `<button type="button" class="d d-${est} ${enSel ? 'en-sel' : ''} ${ext ? 'sel-ext' : ''}" data-dia="${s}" ${r || pasado ? 'disabled' : ''} aria-pressed="${!!enSel}" aria-label="${esc(etiqueta)}"><span>${i}</span></button>`
        : `<span class="d d-${est}" title="${esc(etiqueta)}"><span>${i}</span></span>`;
    }
    return `<div class="mes-grid" role="group" aria-label="${MES[m - 1]} ${y}">
      <div class="mes-nav"><button type="button" class="btn-ico" data-mes="-1" aria-label="Mes anterior" ${mes <= SR.hoy.slice(0, 7) ? 'disabled' : ''}>${icon('izq')}</button>
      <strong>${MES[m - 1]} ${y}</strong>
      <button type="button" class="btn-ico" data-mes="1" aria-label="Mes siguiente">${icon('der')}</button></div>
      <div class="semana" aria-hidden="true">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(d => `<span>${d}</span>`).join('')}</div>
      <div class="dias">${celdas}</div>
      <div class="leyenda" aria-hidden="true"><span><i class="lg lg-ocup"></i>Ocupado</span><span><i class="lg lg-pend"></i>Pendiente</span><span><i class="lg lg-libre"></i>Libre</span></div>
    </div>`;
  }
  const mesSig = (mes, k) => { const [y, m] = mes.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + k, 1)); return iso(d).slice(0, 7); };

  let mesCasa = SR.hoy.slice(0, 7);
  function vistaCasa(c) {
    const occ = SR.reservas.filter(r => r.casa === c.id && r.hasta >= SR.hoy).sort((a, b) => a.desde.localeCompare(b.desde));
    const accion = c.web
      ? `<a class="btn btn-pri" href="#solicitar-${c.id}">Solicitar fechas</a>`
      : (c.url ? `<a class="btn btn-pri" href="${c.url}" target="_blank" rel="noopener">Reservar en su web ${icon('ext')}</a>` : `<span class="btn btn-off" aria-disabled="true">Enlace a su web pendiente</span>`);
    return `<a class="volver" href="#casas">${icon('izq')} Casas</a>
      <div class="cab casa-ficha-cab">${chip(c)}<div><h1>${esc(c.nombre)}</h1><p class="sub">${esc(c.lugar)}, ${esc(c.zona)}${c.plazas ? ` · ${c.plazas} plazas` : ''}</p></div></div>
      <p class="casa-texto">${esc(c.texto)}</p>
      <div class="accion">${accion}</div>
      ${c.web ? `<section class="bloque"><h2>Ocupación</h2>${V.id === 'a' ? tira(c, ocupacion(c.id), mesCasa) : ''}${mesGrid(c, mesCasa)}</section>
      <section class="bloque"><h2>Fechas ocupadas</h2>${occ.length ? `<ul class="occ">${occ.map(r => `<li><span class="occ-f">${fmtRango(r.desde, r.hasta)}</span><span class="occ-t">${esc(r.tipo)}<small>${esc(r.centro)}</small></span>${r.estado === 'pendiente' ? '<span class="tag tag-pend">Pendiente</span>' : '<span class="tag tag-ocup">Ocupado</span>'}</li>`).join('')}</ul>` : '<p class="vacio">Sin ocupaciones próximas.</p>'}</section>`
        : `<p class="nota">Esta casa no se solicita desde aquí. Cuando la delegación la gestione, aparecerá su calendario y el formulario.</p>`}`;
  }

  // ---------- solicitud ----------
  let sol = null;
  function nuevaSol(c) { return { casa: c.id, mes: SR.hoy.slice(0, 7), a: '', b: '', centro: '', centroOtro: '', tipo: '', tipoOtro: '', nombre: '', email: '', err: {}, rangoErr: '' }; }
  function vistaSolicitar(c) {
    if (!sol || sol.casa !== c.id) sol = nuevaSol(c);
    const s = sol;
    const resumen = s.a && s.b ? `Del ${fmtLargo(s.a)} al ${fmtLargo(s.b)} · ${ndias(s.a, s.b)} ${ndias(s.a, s.b) === 1 ? 'día' : 'días'}`
      : s.a ? `Empieza el ${fmtLargo(s.a)}. Ahora toca el último día (o el mismo, si es un solo día).` : 'Toca el primer día y luego el último.';
    const err = k => s.err[k] ? `<span class="error" id="e-${k}">${s.err[k]}</span>` : '';
    return `<a class="volver" href="#casa-${c.id}">${icon('izq')} ${esc(c.nombre)}</a>
      <div class="cab"><h1>Solicitar ${esc(c.nombre)}</h1><p class="sub">La responsable de la delegación confirmará si es posible. Mientras, esas fechas aparecerán como pendientes.</p></div>
      <form id="fsol" novalidate>
        <fieldset class="bloque"><legend>Fechas</legend>
          ${mesGrid(c, s.mes, s)}
          <p class="rango ${s.a && s.b ? 'rango-ok' : ''}" aria-live="polite">${resumen}</p>
          ${s.rangoErr ? `<p class="error" role="alert">${s.rangoErr}</p>` : ''}${err('fechas')}
        </fieldset>
        <fieldset class="bloque"><legend>Centro</legend>
          <label class="campo"><span>Nombre del centro</span><select id="s-centro" aria-describedby="e-centro"><option value="">Elige tu centro</option>${SR.centros.map(x => `<option ${x === s.centro ? 'selected' : ''}>${esc(x)}</option>`).join('')}<option value="otro" ${s.centro === 'otro' ? 'selected' : ''}>Otro…</option></select>${err('centro')}</label>
          ${s.centro === 'otro' ? `<label class="campo"><span>¿Qué centro?</span><input id="s-centro-otro" value="${esc(s.centroOtro)}" autocomplete="organization" aria-describedby="e-centroOtro">${err('centroOtro')}</label>` : ''}
        </fieldset>
        <fieldset class="bloque"><legend>Tipo de actividad</legend>
          <div class="opciones">${[...SR.tipos, 'Otro'].map(t => `<label class="opcion"><input type="radio" name="tipo" value="${t}" ${s.tipo === t ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>${err('tipo')}
          ${s.tipo === 'Otro' ? `<label class="campo"><span>¿Qué actividad?</span><input id="s-tipo-otro" value="${esc(s.tipoOtro)}" aria-describedby="e-tipoOtro">${err('tipoOtro')}</label>` : ''}
        </fieldset>
        <fieldset class="bloque"><legend>Persona de contacto</legend>
          <label class="campo"><span>Nombre y apellidos</span><input id="s-nombre" value="${esc(s.nombre)}" autocomplete="name" aria-describedby="e-nombre">${err('nombre')}</label>
          <label class="campo"><span>Correo</span><input id="s-email" type="email" inputmode="email" value="${esc(s.email)}" autocomplete="email" aria-describedby="e-email">${err('email')}</label>
        </fieldset>
        <button class="btn btn-pri btn-ancho" type="submit">Enviar solicitud</button>
      </form>`;
  }
  function validar(s) {
    const e = {};
    if (!s.a || !s.b) e.fechas = 'Elige el primer y el último día.';
    if (!s.centro) e.centro = 'Elige tu centro, o «Otro».';
    if (s.centro === 'otro' && !s.centroOtro.trim()) e.centroOtro = 'Escribe el nombre del centro.';
    if (!s.tipo) e.tipo = 'Elige el tipo de actividad.';
    if (s.tipo === 'Otro' && !s.tipoOtro.trim()) e.tipoOtro = 'Escribe qué actividad es.';
    if (s.nombre.trim().split(/\s+/).length < 2) e.nombre = 'Escribe nombre y apellidos.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.email.trim())) e.email = 'Revisa el correo: debe ser del tipo nombre@dominio.com.';
    return e;
  }
  const correoSolicitante = r => `Hola, ${r.contacto.split(' ')[0]}:\n\nHemos recibido tu solicitud de ${casa(r.casa).nombre} del ${fmtLargo(r.desde)} al ${fmtLargo(r.hasta)} (${r.tipo}, ${r.centro}).\n\nLa responsable de la delegación confirmará si es posible y te escribirá a este correo. Mientras tanto, esas fechas aparecen como pendientes.\n\nSan Rafael MEF`;
  const correoResponsable = r => `Nueva solicitud de ${casa(r.casa).nombre}\n\n${r.centro} pide la casa del ${fmtLargo(r.desde)} al ${fmtLargo(r.hasta)} para: ${r.tipo}.\nContacto: ${r.contacto} (${r.email}).\n\nEntra en el panel para aceptarla o denegarla.`;
  function vistaEnviada(r) {
    return `<div class="hecho">
      ${V.id === 'b' ? `<div class="sello-grande" aria-hidden="true">${pez}<span>Solicitada</span><small>${fmtRango(r.desde, r.hasta)}</small></div>` : `<span class="hecho-ico">${icon('ok')}</span>`}
      <h1>Solicitud enviada</h1>
      <p>Has pedido <strong>${esc(casa(r.casa).nombre)}</strong> del ${fmtLargo(r.desde)} al ${fmtLargo(r.hasta)}. Las fechas ya aparecen como pendientes.</p>
      <p>Te hemos escrito a <strong>${esc(r.email)}</strong>. Cuando la responsable la acepte o la deniegue, recibirás otro correo.</p>
      <details class="correo"><summary>${icon('correo')} Correo que recibes tú</summary><pre>${esc(correoSolicitante(r))}</pre></details>
      <details class="correo"><summary>${icon('correo')} Aviso que recibe srdlmef@gmail.com</summary><pre>${esc(correoResponsable(r))}</pre></details>
      <div class="accion"><a class="btn" href="#casa-${r.casa}">Ver ${esc(casa(r.casa).nombre)}</a><a class="btn btn-pri" href="#panel">Ver cómo lo recibe la responsable</a></div>
    </div>`;
  }

  // ---------- recursos ----------
  let fRec = { cat: 'Todo', q: '' };
  function vistaRecursos() {
    const cats = ['Todo', ...new Set(SR.recursos.map(r => r.cat))];
    const q = fRec.q.trim().toLowerCase();
    const rs = SR.recursos.filter(r => (fRec.cat === 'Todo' || r.cat === fRec.cat) && (!q || (r.titulo + ' ' + r.desc).toLowerCase().includes(q)));
    const accion = { PDF: ['pdf', 'Abrir PDF'], Lista: ['lista', 'Ver lista'], Vídeo: ['video', 'Ver vídeo'], Web: ['web', 'Abrir web'] };
    const grupos = {};
    rs.forEach(r => (grupos[r.cat] = grupos[r.cat] || []).push(r));
    return `<div class="cab"><h1>Recursos</h1><p class="sub">Guiones, libros, vídeos y webs para los centros.</p></div>
      <label class="buscar">${icon('buscar')}<span class="sr-only">Buscar recurso</span><input id="r-q" type="search" placeholder="Buscar: círculos, novelas, vídeo…" value="${esc(fRec.q)}"></label>
      <div class="chips" role="group" aria-label="Categoría">${cats.map(c => `<button type="button" class="chip" aria-pressed="${fRec.cat === c}" data-frec="${c}">${c}</button>`).join('')}</div>
      <div id="r-res">${rs.length ? Object.entries(grupos).map(([g, xs]) => `<section class="rec-grupo"><h2 class="grupo">${g}</h2><ul class="recs">${xs.map(r => `<li class="rec">
        <span class="rec-tipo rec-${accion[r.tipo][0]}">${icon(accion[r.tipo][0])}<span>${r.tipo}</span></span>
        <span class="rec-cuerpo"><span class="rec-tit">${esc(r.titulo)}</span><span class="rec-desc">${esc(r.desc)}</span></span>
        <a class="rec-acc" href="${r.url || '#recursos'}" ${r.url ? 'target="_blank" rel="noopener"' : 'data-demo="1"'}>${accion[r.tipo][1]}</a></li>`).join('')}</ul></section>`).join('')
      : `<p class="vacio">Nada coincide con «${esc(fRec.q)}». Prueba con otra palabra.</p>`}</div>`;
  }

  // ---------- panel ----------
  let logeada = false, panelTab = 'solicitudes', denegando = null, ultimoCorreo = null;
  function vistaPanel() {
    if (!logeada) return `<div class="login">
      <span class="login-pez">${pez}</span>
      <h1>Panel de la delegación</h1>
      <p>Solo puede entrar la cuenta de la delegación.</p>
      <button type="button" class="btn btn-google" id="login"><svg viewBox="0 0 24 24" class="ico g" aria-hidden="true"><path d="M21.6 12.2c0-.7-.1-1.3-.2-1.9H12v3.7h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z" fill="#4285F4" stroke="none"/><path d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z" fill="#34A853" stroke="none"/><path d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2z" fill="#FBBC05" stroke="none"/><path d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.4 10C7.2 7.7 9.4 5.9 12 5.9z" fill="#EA4335" stroke="none"/></svg>Entrar con Google</button>
      <p class="nota">Acceso permitido: srdlmef@gmail.com</p></div>`;
    const pend = SR.reservas.filter(r => r.estado === 'pendiente').sort((a, b) => (a.enviada || '').localeCompare(b.enviada || ''));
    const ptabs = [['solicitudes', `Solicitudes${pend.length ? ' ' + pend.length : ''}`], ['casas', 'Casas'], ['actividades', 'Actividades'], ['recursos', 'Recursos']];
    let cuerpo = '';
    if (panelTab === 'solicitudes') {
      cuerpo = (ultimoCorreo ? `<details class="correo" open><summary>${icon('correo')} Correo enviado a ${esc(ultimoCorreo.to)}</summary><pre>${esc(ultimoCorreo.txt)}</pre></details>` : '') +
        (pend.length ? `<ul class="sols">${pend.map(r => `<li class="sol">
          <div class="sol-cab">${chip(casa(r.casa))}<strong>${esc(casa(r.casa).nombre)}</strong><span class="sol-f">${fmtRango(r.desde, r.hasta)}</span></div>
          <p class="sol-det">${esc(r.tipo)} · ${esc(r.centro)}</p>
          <p class="sol-con">${esc(r.contacto)} · <span class="sel">${esc(r.email)}</span></p>
          ${denegando === r.id
            ? `<form class="denegar" data-id="${r.id}"><label class="campo"><span>Motivo (se enviará a ${esc(r.contacto.split(' ')[0])})</span><textarea id="motivo" rows="3" required>Esas fechas ya estaban comprometidas con otra actividad de la delegación.</textarea></label>
               <div class="sol-acc"><button type="button" class="btn" data-cancel="1">Cancelar</button><button class="btn btn-peligro" type="submit">Denegar y avisar</button></div></form>`
            : `<div class="sol-acc"><button type="button" class="btn" data-den="${r.id}">Denegar…</button><button type="button" class="btn btn-pri" data-apr="${r.id}">Aceptar</button></div>`}
        </li>`).join('')}</ul>` : `<p class="vacio">No hay solicitudes pendientes. Cuando alguien pida una casa, te llegará un correo y aparecerá aquí.</p>`);
    } else if (panelTab === 'casas') {
      cuerpo = `<ul class="admin-lista">${SR.casas.map(c => `<li>${chip(c)}<span class="al-nom">${esc(c.nombre)}<small>${esc(c.zona)}${c.plazas ? ' · ' + c.plazas + ' plazas' : ''}</small></span>
        <label class="switch"><input type="checkbox" data-web="${c.id}" ${c.web ? 'checked' : ''}><span>Se solicita por esta web</span></label></li>`).join('')}</ul>
        <button type="button" class="btn btn-ancho" data-demo="1">Añadir casa</button>`;
    } else if (panelTab === 'actividades') {
      cuerpo = `<ul class="admin-lista">${SR.delegacion.map(d => `<li><span class="al-f">${fmtRango(d.desde, d.hasta)}</span><span class="al-nom">${esc(d.titulo)}<small>${esc(d.lugar)} · ${esc(d.para)}</small></span><button type="button" class="enlace" data-demo="1">Editar</button></li>`).join('')}</ul>
        <button type="button" class="btn btn-ancho" data-demo="1">Añadir actividad</button>`;
    } else {
      cuerpo = `<ul class="admin-lista">${SR.recursos.slice(0, 8).map(r => `<li><span class="al-f">${r.tipo}</span><span class="al-nom">${esc(r.titulo)}<small>${r.cat}</small></span><button type="button" class="enlace" data-demo="1">Editar</button></li>`).join('')}</ul>
        <button type="button" class="btn btn-ancho" data-demo="1">Añadir recurso (PDF, vídeo o enlace)</button>`;
    }
    return `<div class="cab cab-panel"><h1>Panel</h1><p class="sub">Sesión: srdlmef@gmail.com · <button type="button" class="enlace" id="logout">Salir</button></p></div>
      <div class="ptabs" role="tablist">${ptabs.map(([k, t]) => `<button type="button" role="tab" class="ptab" aria-selected="${panelTab === k}" data-ptab="${k}">${t}</button>`).join('')}</div>
      <div class="pcuerpo">${cuerpo}</div>`;
  }

  // ---------- router ----------
  function render(focus) {
    const h = (location.hash || '#calendario').slice(1);
    let html, tab = h;
    if (h.startsWith('casa-') && casa(h.slice(5))) { html = vistaCasa(casa(h.slice(5))); tab = 'casas'; }
    else if (h.startsWith('solicitar-') && casa(h.slice(10))?.web) { html = vistaSolicitar(casa(h.slice(10))); tab = 'casas'; }
    else if (h.startsWith('enviada-')) { const r = SR.reservas.find(x => x.id === h.slice(8)); html = r ? vistaEnviada(r) : vistaCalendario(); tab = 'casas'; }
    else if (h === 'casas') html = vistaCasas();
    else if (h === 'recursos') html = vistaRecursos();
    else if (h === 'panel') html = vistaPanel();
    else { html = vistaCalendario(); tab = 'calendario'; }
    const v = $('#view');
    v.innerHTML = html;
    v.dataset.vista = tab;
    document.querySelectorAll('[data-tab]').forEach(a => a.setAttribute('aria-current', a.dataset.tab === tab ? 'page' : 'false'));
    if (V.id === 'c' && tab === 'calendario') flaps();
    if (focus) { window.scrollTo(0, 0); v.focus({ preventScroll: true }); }
  }
  function flaps() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    document.querySelectorAll('.tablero .ev').forEach((el, i) => { el.style.animationDelay = (i * 45) + 'ms'; el.classList.add('flap'); });
  }
  window.addEventListener('hashchange', () => render(true));

  document.addEventListener('click', e => {
    const t = e.target.closest('button, a, [data-dia]');
    if (!t) return;
    if (t.dataset.demo) { e.preventDefault(); toast('En el prototipo esto no hace nada todavía.'); return; }
    if (t.dataset.fcal) { filtroCal = t.dataset.fcal; render(); return; }
    if (t.dataset.frec) { fRec.cat = t.dataset.frec; render(); return; }
    if (t.dataset.mes) {
      const k = +t.dataset.mes;
      if (sol && location.hash.startsWith('#solicitar-')) sol.mes = mesSig(sol.mes, k); else mesCasa = mesSig(mesCasa, k);
      render(); return;
    }
    if (t.dataset.dia && sol) {
      const d = t.dataset.dia;
      sol.rangoErr = ''; delete sol.err.fechas;
      if (!sol.a || sol.b || d < sol.a) { sol.a = d; sol.b = ''; }
      else if (!libre(sol.casa, sol.a, d)) sol.rangoErr = `Entre el ${fmtRango(sol.a, sol.a)} y el ${fmtRango(d, d)} hay días ocupados. Elige otras fechas.`;
      else sol.b = d;
      render(); return;
    }
    if (t.id === 'f-limpiar') { fCasas.desde = fCasas.hasta = ''; render(); return; }
    if (t.id === 'login') { logeada = true; render(); return; }
    if (t.id === 'logout') { logeada = false; render(); return; }
    if (t.dataset.ptab) { panelTab = t.dataset.ptab; denegando = null; render(); return; }
    if (t.dataset.den) { denegando = t.dataset.den; ultimoCorreo = null; render(); $('#motivo')?.focus(); return; }
    if (t.dataset.cancel) { denegando = null; render(); return; }
    if (t.dataset.apr) {
      const r = SR.reservas.find(x => x.id === t.dataset.apr);
      r.estado = 'aprobada';
      ultimoCorreo = { to: r.email, txt: `Hola, ${r.contacto.split(' ')[0]}:\n\nTu solicitud de ${casa(r.casa).nombre} del ${fmtLargo(r.desde)} al ${fmtLargo(r.hasta)} está aprobada. ¡Que vaya muy bien!\n\nSan Rafael MEF` };
      toast(`Aceptada. Se ha avisado a ${r.contacto.split(' ')[0]}.`); render(); return;
    }
  });
  document.addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target;
    if (f.id === 'fsol') {
      sol.err = validar(sol);
      if (Object.keys(sol.err).length) { render(); $('.error')?.closest('.bloque')?.scrollIntoView({ block: 'start' }); return; }
      const r = {
        id: 'n' + Date.now(), casa: sol.casa, desde: sol.a, hasta: sol.b,
        tipo: sol.tipo === 'Otro' ? sol.tipoOtro.trim() : sol.tipo,
        centro: sol.centro === 'otro' ? sol.centroOtro.trim() : sol.centro,
        contacto: sol.nombre.trim(), email: sol.email.trim(), estado: 'pendiente', enviada: SR.hoy
      };
      console.assert(libre(r.casa, r.desde, r.hasta), 'la solicitud no pisa fechas');
      SR.reservas.push(r); sol = null;
      location.hash = 'enviada-' + r.id;
    }
    if (f.classList.contains('denegar')) {
      const r = SR.reservas.find(x => x.id === f.dataset.id);
      const motivo = $('#motivo').value.trim();
      if (!motivo) { toast('Escribe el motivo para poder denegarla.'); return; }
      SR.reservas.splice(SR.reservas.indexOf(r), 1);
      ultimoCorreo = { to: r.email, txt: `Hola, ${r.contacto.split(' ')[0]}:\n\nSentimos decirte que tu solicitud de ${casa(r.casa).nombre} del ${fmtLargo(r.desde)} al ${fmtLargo(r.hasta)} no ha podido aceptarse.\n\nMotivo: ${motivo}\n\nPuedes pedir otras fechas desde la web.\n\nSan Rafael MEF` };
      denegando = null; toast(`Denegada. Las fechas vuelven a estar libres.`); render();
    }
  });
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'r-q') { fRec.q = t.value; const pos = t.selectionStart; render(); const n = $('#r-q'); n.focus(); n.setSelectionRange(pos, pos); return; }
    if (!sol) return;
    const map = { 's-centro-otro': 'centroOtro', 's-tipo-otro': 'tipoOtro', 's-nombre': 'nombre', 's-email': 'email' };
    if (map[t.id]) { sol[map[t.id]] = t.value; delete sol.err[map[t.id]]; }
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 's-centro') { sol.centro = t.value; delete sol.err.centro; render(); if (t.value === 'otro') $('#s-centro-otro')?.focus(); return; }
    if (t.name === 'tipo') { sol.tipo = t.value; delete sol.err.tipo; render(); if (t.value === 'Otro') $('#s-tipo-otro')?.focus(); return; }
    if (t.id === 'f-zona') { fCasas.zona = t.value; render(); return; }
    if (t.id === 'f-plazas') { fCasas.plazas = +t.value; render(); return; }
    if (t.id === 'f-desde') { fCasas.desde = t.value; if (fCasas.hasta && fCasas.hasta < t.value) fCasas.hasta = ''; render(); return; }
    if (t.id === 'f-hasta') { fCasas.hasta = t.value; render(); return; }
    if (t.dataset.web) { const c = casa(t.dataset.web); c.web = t.checked; toast(c.web ? `${c.nombre} ya se puede solicitar desde la web.` : `${c.nombre} pasa a enlazar a su web.`); return; }
  });

  render();
})();
