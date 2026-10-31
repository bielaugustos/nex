import React, { useState } from 'react';
import { CirclesThreePlus } from '@phosphor-icons/react';
import RuleCard from '../components/RuleCard';
import RulesOnboarding from '../components/RulesOnboarding.jsx';
import TemplateCard from '../components/TemplateCard';
import Modal from '../components/Modal';
import RuleFormDialog from '../components/RuleFormDialog';
import DataManagement from '../components/DataManagement.jsx';
import NexoAccount from '../components/NexoAccount.jsx';
import { useStored } from '../hooks/useStored';
import { useNexo } from '../store/NexoContext';

const defaultCategories = ['Fundação', 'Escrita', 'Estudo', 'Programação'];
const ruleExamples = [
  { category: 'Fundação', trigger: 'Ao iniciar uma sessão de foco', action: 'Ativar Não Perturbe e abrir o editor.' },
  { category: 'Escrita', trigger: 'Quando o objetivo for Escrita', action: 'Tocar uma playlist sem letras.' },
  { category: 'Estudo', trigger: 'Após 50 minutos de foco', action: 'Fazer uma pausa de 5 minutos.' },
  { category: 'Programação', trigger: 'Ao iniciar uma tarefa de Programação', action: 'Abrir o quadro de referências.' },
];

export default function Habits() {
  const {
    rules, templates, toggleRule, deleteRule, addRule, editRule, setNotice, ruleEvents,
  } = useNexo();
  const [customGoals] = useStored('focus-goals', []);
  const [rulesIntro, setRulesIntro] = useStored('rules-onboarding-v1', { status: 'intro', endsAt: null });
  const [modal, setModal] = useState('');
  const [category, setCategory] = useState('Todas');
  const [ruleCategory, setRuleCategory] = useState('Fundação');
  const [ruleName, setRuleName] = useState('');
  const [ruleDescription, setRuleDescription] = useState('');
  const [ruleTrigger, setRuleTrigger] = useState('focus_start');
  const [ruleAction, setRuleAction] = useState('reminder');
  const [afterMinutes, setAfterMinutes] = useState('25');
  const [afterFocuses, setAfterFocuses] = useState('1');
  const [editingRuleId, setEditingRuleId] = useState(null);
  const categories = ['Todas', ...defaultCategories, ...customGoals
    .map((goal) => goal.name)
    .filter((name) => name && !defaultCategories.includes(name))];

  const handleSave = (name, description, ruleCategory, trigger, action, minutes, focuses) => {
    if (editingRuleId !== null) {
      const changes = {
        name,
        description,
        category: ruleCategory,
        trigger,
        action,
        afterMinutes: Number(minutes),
        afterFocuses: Number(focuses),
      };
      editRule(editingRuleId, changes);
      setNotice({
        variant: 'info',
        title: 'Regra atualizada',
        message: 'Regra atualizada',
      });
    } else {
      addRule(
        name,
        description,
        ruleCategory,
        trigger,
        action,
        Number(minutes),
        Number(focuses),
      );
      setNotice({
        variant: 'info',
        title: 'Regra criada',
        message: 'Regra criada',
      });
    }
  };

  const handleClose = () => {
    setModal('');
    setRuleCategory('Fundação');
    setRuleName('');
    setRuleDescription('');
    setRuleTrigger('focus_start');
    setRuleAction('reminder');
    setAfterMinutes('25');
    setAfterFocuses('1');
    setEditingRuleId(null);
  };

  const handleNewRule = () => {
    handleClose();
    setModal('rule');
  };

  const handleEditRule = (rule) => {
    setEditingRuleId(rule.id);
    setRuleCategory(
      rule.trigger === 'cycle_focus_count' || rule.trigger === 'break_end'
        ? 'Todas'
        : rule.category || 'Fundação',
    );
    setRuleName(rule.name);
    setRuleDescription(rule.description || '');
    setRuleTrigger(rule.trigger || 'focus_start');
    setRuleAction(rule.action || 'reminder');
    setAfterMinutes(String(rule.afterMinutes ?? 25));
    setAfterFocuses(String(rule.afterFocuses ?? 1));
    setModal('rule');
  };

  const handleDeleteRule = (id) => {
    const rule = rules.find((item) => item.id === id);
    if (!rule || !window.confirm(`Excluir a regra "${rule.name}"?`)) return;
    deleteRule(id);
  };

  const handleTemplateSelect = (template) => {
    handleClose();
    setRuleName(template.name);
    setRuleDescription(template.description);
    setModal('rule');
  };

  const visibleRules = category === 'Todas'
    ? rules
    : rules.filter((rule) => (rule.category || 'Fundação') === category);
  const visibleExamples = category === 'Todas'
    ? ruleExamples
    : ruleExamples.filter((example) => example.category === category);

  if (rulesIntro?.status !== 'finished') {
    return (
      <div className="rules-onboarding-shell rules-page">
        <RulesOnboarding onFinish={() => setRulesIntro({ status: 'finished', endsAt: null })} />
      </div>
    );
  }

  return (
    <div className="rules-page">
      <div className="section-head">
        <h3>REGRAS ATIVAS</h3>
        <button className="text-action" onClick={handleNewRule}>
          + Nova Regra
        </button>
      </div>

      <section className="habits-summary-card">
        <div className="habits-summary-top">
          <div className="habits-summary-icon" aria-hidden="true">
            <CirclesThreePlus size={22} weight="regular" />
          </div>
          <span className="habits-summary-count">
            {rules.filter((rule) => rule.enabled).length}
          </span>
        </div>
        <h2>HABITOS E COMPORTAMENTOS</h2>
        <h3>Regras</h3>
        <p>Pequenas decisões prévias que eliminam a fadiga mental. Transforme intenções profissionais em ações automáticas diárias.</p>
      </section>

      <div className="category-filter" aria-label="Filtrar regras por categoria">
        {categories.map((item) => (
          <button
            key={item}
            className={category === item ? 'category-filter-option selected' : 'category-filter-option'}
            onClick={() => setCategory(item)}
            type="button"
          >
            {item}
          </button>
        ))}
      </div>

      <div className="rules">
        {visibleRules.map((r) => (
          <RuleCard
            key={r.id}
            rule={r}
            onToggle={toggleRule}
            onEdit={handleEditRule}
            onDelete={handleDeleteRule}
          />
        ))}
      </div>

      <h3 className="models-title">ATIVIDADE RECENTE</h3>
      <div className="rules">
        {ruleEvents.length === 0 ? (
          <p className="hint">Nenhum lembrete disparado ainda.</p>
        ) : ruleEvents.slice(0, 5).map((event) => (
          <article className="rule" key={event.id}>
            <div className="rule-info">
              <b>{event.ruleName}</b>
              <p>
                {event.eventType === 'focus_start'
                  ? 'Início do foco'
                  : event.eventType === 'focus_elapsed'
                    ? 'Tempo de foco atingido'
                    : event.eventType === 'cycle_focus_count'
                      ? 'Quantidade de focos atingida'
                      : event.eventType === 'break_end'
                        ? 'Descanso concluído'
                        : 'Conclusão do foco'}
                {' · '}
                {event.status === 'confirmed' ? 'Confirmado' : event.status === 'dismissed' ? 'Dispensado' : 'Exibido'}
              </p>
            </div>
          </article>
        ))}
      </div>

      <h3 className="models-title">EXEMPLOS DE GATILHOS E AÇÕES</h3>
      <div className="rule-examples">
        {visibleExamples.map((example) => (
          <article className="rule-example" key={example.category}>
            <b>{example.category}</b>
            <span><strong>gatilho:</strong> {example.trigger}</span>
            <span><strong>ação:</strong> {example.action}</span>
          </article>
        ))}
      </div>

      <h3 className="models-title">MODELOS</h3>
      <div className="templates">
        {templates.map((t) => (
          <TemplateCard key={t.name} template={t} onSelect={handleTemplateSelect} />
        ))}
      </div>

      <p className="hint">
        As regras são simulações locais. Integrações com dispositivos e Spotify
        serão adicionadas em etapas futuras.
      </p>

      <DataManagement />
      <NexoAccount />

      <Modal
        open={modal === 'rule'}
        onClose={handleClose}
        variant="drawer"
        closeIcon="caret"
        className="rule-form-drawer"
      >
        <RuleFormDialog
          name={ruleName}
          description={ruleDescription}
          category={ruleCategory}
          categories={categories}
          trigger={ruleTrigger}
          action={ruleAction}
          afterMinutes={afterMinutes}
          afterFocuses={afterFocuses}
          onAfterMinutesChange={setAfterMinutes}
          onAfterFocusesChange={setAfterFocuses}
          isEditing={editingRuleId !== null}
          onNameChange={setRuleName}
          onDescriptionChange={setRuleDescription}
          onCategoryChange={setRuleCategory}
          onTriggerChange={(value) => {
            setRuleTrigger(value);
            if (value === 'cycle_focus_count' || value === 'break_end') {
              setRuleCategory('Todas');
            }
          }}
          onActionChange={setRuleAction}
          onSave={handleSave}
          onClose={handleClose}
        />
      </Modal>
    </div>
  );
}
