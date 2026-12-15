import React from 'react';
import { Helmet } from 'react-helmet-async';
import { PLAY_STORE_URL } from '../lib/wallView';

/**
 * /reseñas: las opiniones reales están en Google Play, donde cada una viene de
 * alguien que instaló la app. Aquí no se muestran reseñas escritas por nosotros:
 * Google y la ley de consumo las tratan como engañosas. Por eso la página va con
 * noindex y fuera del sitemap hasta que tenga reseñas verificables propias.
 */
const Reviews: React.FC = () => {
  return (
    <>
      <Helmet>
        <title>Reseñas de UniCali en Google Play | UniCali</title>
        <meta name="description" content="Las opiniones sobre UniCali las escriben quienes usan la app en Google Play. Ahí puedes leerlas y dejar la tuya." />
        <meta name="robots" content="noindex, follow" />
        <link rel="canonical" href="https://www.unicali.app/reseñas" />
      </Helmet>

      <div className="container section-standard">
        <div className="reveal">
          <h1 style={{ fontSize: '2.4rem', marginBottom: '0.5rem' }}>Reseñas de UniCali</h1>
          <p style={{ color: 'var(--text-dim)', lineHeight: 1.6, maxWidth: '40rem' }}>
            Las opiniones sobre UniCali están en Google Play. Cada una la escribe alguien que instaló la app,
            y ahí también puedes dejar la tuya.
          </p>
        </div>

        <div style={{ marginTop: '2.5rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }} className="reveal">
          <a href={PLAY_STORE_URL} className="btn btn--primary" target="_blank" rel="noopener noreferrer">
            Ver reseñas en Google Play
          </a>
          <a href="/descargar" className="btn-minimal">Descargar UniCali</a>
        </div>
      </div>
    </>
  );
};

export default Reviews;
