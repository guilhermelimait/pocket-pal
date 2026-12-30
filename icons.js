const paths={
 Brows:'M2 9Q6 5 10 8M14 8Q18 5 22 9M3 15Q6 11 10 15M14 15Q18 11 21 15M7 15v1M17 15v1',
 Start:'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z',
 Face:'M12 2a10 10 0 1 0 .01 0M8 9v1m8-1v1m-8 4q4 5 8 0',
 Hair:'M3 15C0 0 22-3 21 15l-4-4-2-4c-2 4-6 5-10 5l-2 3ZM5 13q0 8 7 8t7-8',
 Eyes:'M2 12Q12-2 22 12Q12 26 2 12ZM12 8.5a3.5 3.5 0 1 0 .01 0',
 Body:'M12 2a2.6 2.6 0 1 0 .01 0M3 8l6 2v4l-2 8m14-14-6 2v4l2 8m-7 0 2-6 2 6',
 Outfit:'M8 3Q12 9 16 3L22 7 19 12 17 11V21H7V11L5 12 2 7Z',
 Extras:'M5 8h14l2 13H3L5 8ZM9 10V6a3 3 0 0 1 6 0v4',
 Studio:'M3 7h4l2-3h6l2 3h4v13H3z M12 10a3.5 3.5 0 1 0 .01 0',
 folder:'M2 7V4h7l3 3h9v3M2 7v12h17l3-9H5L2 19',
 save:'M4 3h12l5 5v13H3V3z M7 3v6h9V3M7 21v-8h10v8',
 download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
 undo:'M3 10a9 9 0 1 1 2 8M3 4v6h6',
 shuffle:'M3 6h2c7 0 6 12 13 12h3M3 18h2q3 0 5-4m4-6q1-2 4-2h3m-3-3 3 3-3 3m0 6 3 3-3 3',
 spin:'M6 17c-8-3-4-10 6-10s14 7 5 10h-6m3-3-3 3 3 3',
 camera:'M3 7h4l2-3h6l2 3h4v13H3z M12 10a3.5 3.5 0 1 0 .01 0',
 image:'M3 3h18v18H3z M3 18l6-6 4 4 4-5 4 5M8 7v1',
 back:'M20 12H4m7-7-7 7 7 7',next:'M4 12h16m-7-7 7 7-7 7',check:'M5 12l5 5L20 6',
 pause:'M8 5v14m8-14v14',play:'M6 4v16l13-8z'
};
export function icon(name){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  svg.classList.add('icon');path.setAttribute('d',paths[name]);svg.append(path);return svg;
}