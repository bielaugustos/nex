import React from 'react';
import { ArrowRight, CheckCircle, Sparkle } from '@phosphor-icons/react';
import { PLAN_CATALOG, BILLING_AVAILABLE } from '../../lib/planCatalog.js';
import '../../styles/nexoPlusOffer.css';

export default function NexoPlusOffer() {
  const [expanded, setExpanded] = React.useState(false);

  return (
    <section className="nexo-plus-offer" aria-labelledby="nexo-plus-title">
      <div className="nexo-plus-offer__top">
        <span className="nexo-plus-offer__eyebrow">
          <Sparkle size={15} aria-hidden="true" />
          PRÓXIMOS RECURSOS
        </span>
        <span className="nexo-plus-offer__status">em preparação</span>
      </div>
      <h3 id="nexo-plus-title">Seu progresso pode ir mais longe.</h3>
      <p>
        O aplicativo continuará gratuito para organizar seu foco e suas oportunidades.
        Estamos preparando recursos avançados para quem quiser aprofundar a própria evolução.
      </p>
      <button
        className="nexo-plus-offer__toggle"
        type="button"
        aria-expanded={expanded}
        aria-controls="nexo-plus-benefits"
        onClick={() => setExpanded((value) => !value)}
      >
        {expanded ? 'Ocultar comparação' : 'Conhecer os planos'}
        <span className="nexo-plus-offer__icon">
          <ArrowRight size={11} aria-hidden="true" />
        </span>
      </button>
      {expanded && (
        <div id="nexo-plus-benefits" className="nexo-plus-offer__comparison">
          {Object.values(PLAN_CATALOG).map((plan) => (
            <div className="nexo-plus-offer__plan" key={plan.id}>
              <h4>{plan.name}</h4>
              <ul>
                {plan.benefits.map((benefit) => (
                  <li key={benefit}>
                    <CheckCircle size={15} aria-hidden="true" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="nexo-plus-offer__disclaimer">
            {BILLING_AVAILABLE
              ? 'Veja os termos antes de assinar.'
              : 'Prévia dos benefícios. Preços, limites e assinaturas ainda não estão disponíveis. Nenhuma cobrança será realizada.'}
          </p>
        </div>
      )}
    </section>
  );
}
