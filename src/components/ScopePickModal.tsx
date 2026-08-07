import { Building2, User, X } from 'lucide-react';
import type { AppState, Scope } from '../types';
import { formatMoneyPlain } from '../lib/finance';

interface Props {
  state: AppState;
  onClose: () => void;
  onPick: (scope: Scope) => void;
}

export function ScopePickModal({ state, onClose, onPick }: Props) {
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet sheet-sm" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grab" />
        <header className="sheet-head">
          <div>
            <p className="eyebrow">Addım 1</p>
            <h2>Hansı hesab?</h2>
          </div>
          <button type="button" className="icon-btn sheet-close" onClick={onClose} aria-label="Bağla">
            <X size={18} />
          </button>
        </header>

        <div className="sheet-body">
          <p className="muted-text">
            Əvvəlcə şəxsi və ya şirkət hesabını seçin, sonra qeydi əlavə edin.
          </p>

          <div className="scope-pick-grid">
            <button type="button" className="scope-pick-card personal" onClick={() => onPick('personal')}>
              <span className="scope-pick-icon">
                <User size={28} />
              </span>
              <strong>{state.profile.personalName}</strong>
              <span className="scope-pick-label">Şəxsi</span>
              <em>{formatMoneyPlain(state.balances.personal, state.currency)}</em>
              <span className="scope-pick-cta">Davam et →</span>
            </button>

            <button type="button" className="scope-pick-card business" onClick={() => onPick('business')}>
              <span className="scope-pick-icon">
                <Building2 size={28} />
              </span>
              <strong>{state.profile.businessName}</strong>
              <span className="scope-pick-label">Şirkət</span>
              <em>{formatMoneyPlain(state.balances.business, state.currency)}</em>
              <span className="scope-pick-cta">Davam et →</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
