// Source contract complements manual browser navigation checks.
import {it,expect} from 'vitest';
import app from '../../App.jsx?raw';
import help from '../../components/NexAssistant.jsx?raw';
import privacy from '../../components/DataManagement.jsx?raw';
import focus from '../../components/FocusHomeMetrics.jsx?raw';
it('routes analytics through privacy and removes the old focus modal',()=>{
 expect(privacy).toContain('onClick={onOpenAnalytics}>análise pessoal');
 expect(help).toContain('<DataManagement onOpenAnalytics={onOpenAnalytics}');
 expect(help).toContain('<PersonalAnalyticsPanel />');
 expect(app).toContain('if (assistantAnalyticsOpen) { setAssistantAnalyticsOpen(false); return; }');
 expect(focus).not.toContain('setAnalyticsOpen');
});
