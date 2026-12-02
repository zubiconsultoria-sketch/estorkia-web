/* Estorkia · analítica: solo con consentimiento explícito */
/* analytics: only with explicit consent. The consent banner must set
   window.estorkiaConsent = { analytics: true }. No cookies or storage are written here. */
export const track = (name, props) => {
  const c = window.estorkiaConsent;
  if (!c || c.analytics !== true) return false;
  if (typeof window.gtag === 'function') window.gtag('event', name, props);
  else if (typeof window.plausible === 'function') window.plausible(name, { props });
  else if (Array.isArray(window.dataLayer)) window.dataLayer.push(Object.assign({ event: name }, props));
  else return false;
  return true;
};

export function init() {
  window.estorkiaTrack = track;
}
