export function renderDialogos() {
  return `<section class="dialogos" id="dia-logos" aria-labelledby="dialogos-title">
    <div class="dialogos-stage">
      <div class="dialogos-copy"><h2 id="dialogos-title">Dia-Logos</h2><p class="dialogos-subtitle">From conversation to creation.</p><p>Sovereign Engineering wouldn't exist without the work of John Vervaeke. The whole point of our program is to make room for a <strong>shared flow state</strong>, to tap into distributed cognition, to have deep conversations and an ongoing dia-Logos about what to build, how to build it, and whom to build it for.</p></div>
      <figure class="dialogos-portrait">
        <div class="dialogos-art">
          <picture>
            <source type="image/webp" srcset="/images/dialogue/john-vervaeke-lines.webp">
            <img class="dialogos-bridge" src="/images/dialogue/john-vervaeke-lines.png" alt="" aria-hidden="true" width="1112" height="1415" decoding="async">
          </picture>
          <picture>
            <source type="image/webp" srcset="/images/dialogue/john-vervaeke-lines.webp">
            <img class="dialogos-lines" src="/images/dialogue/john-vervaeke-lines.png" alt="" aria-hidden="true" width="1112" height="1415" decoding="async">
          </picture>
          <picture>
            <source type="image/webp" srcset="/images/dialogue/john-vervaeke-pencil.webp">
            <img class="dialogos-sketch" src="/images/dialogue/john-vervaeke-pencil.png" alt="Pencil portrait of John Vervaeke" width="1112" height="1415" decoding="async">
          </picture>
          <canvas role="img" aria-label="Six dots in two speech bubbles become stars, then connecting lines reveal a portrait before fading into a pencil sketch of John Vervaeke"></canvas>
        </div>
        <figcaption><a href="https://johnvervaeke.com/">John Vervaeke ↗</a></figcaption>
      </figure>
    </div>
  </section><script type="module" src="/src/dialogos.js"></script>`;
}
