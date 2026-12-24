import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { motion } from 'motion/react';
import type { LucideIcon } from 'lucide-react';
import {
  ChevronRight,
  Download,
  FileText,
  Lock,
  Monitor,
  Moon,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  User,
  Volume2,
} from 'lucide-react';
import type { ThemeMode } from '../types';
import { APP_VERSION, CURRENCIES, getCurrency } from '../data/catalog';
import { useAppStore, toAppState } from '../store/useAppStore';
import { useUI } from '../context/UIContext';
import { useSound } from '../hooks/useSound';
import { todayISO } from '../lib/date';
import { pluralize } from '../lib/format';
import {
  createBackup,
  exportTransactionsCSV,
  parseBackup,
  saveExportFile,
} from '../lib/export';
import { Avatar } from '../components/Avatar';
import { LogoMark } from '../components/Logo';

const THEME_OPTIONS: { value: ThemeMode; label: string; icon: LucideIcon }[] = [
  { value: 'light', label: 'Clair', icon: Sun },
  { value: 'dark', label: 'Sombre', icon: Moon },
  { value: 'system', label: 'Système', icon: Monitor },
];

export function Settings() {
  const settings = useAppStore((state) => state.settings);
  const isDemo = useAppStore((state) => state.isDemo);
  const updateSettings = useAppStore((state) => state.updateSettings);
  const importState = useAppStore((state) => state.importState);
  const resetDemo = useAppStore((state) => state.resetDemo);
  const clearAll = useAppStore((state) => state.clearAll);
  const { openModal, notify, lockNow, setPage } = useUI();
  const sound = useSound();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [nameInput, setNameInput] = useState(settings.name);
  useEffect(() => {
    setNameInput(settings.name);
  }, [settings.name]);

  const pinEnabled = Boolean(settings.pinHash);
  const nameDirty = nameInput.trim() !== '' && nameInput.trim() !== settings.name;

  const handleSaveName = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    updateSettings({ name: trimmed });
    notify('Profil mis à jour');
  };

  const handleCurrency = (code: string) => {
    updateSettings({ currency: code });
    notify(`Devise d’affichage : ${getCurrency(code).label}`, 'info');
  };

  const handleLockNow = () => {
    sound('lock');
    lockNow();
    setPage('dashboard');
  };

  const handleExportBackup = async () => {
    try {
      const snapshot = toAppState(useAppStore.getState());
      const content = createBackup(snapshot);
      const mode = await saveExportFile(
        `compte-clair-sauvegarde-${todayISO()}.json`,
        content,
        'application/json;charset=utf-8',
      );
      notify(mode === 'shared' ? 'Sauvegarde prête à être partagée' : 'Sauvegarde téléchargée');
    } catch {
      notify('Impossible de générer la sauvegarde.', 'danger');
      sound('warning');
    }
  };

  const handleExportCsv = async () => {
    try {
      const snapshot = toAppState(useAppStore.getState());
      const content = exportTransactionsCSV(snapshot.transactions);
      const mode = await saveExportFile(
        `compte-clair-operations-${todayISO()}.csv`,
        content,
        'text/csv;charset=utf-8',
      );
      notify(mode === 'shared' ? 'Export prêt à être partagé' : 'Export CSV téléchargé');
    } catch {
      notify('Impossible de générer l’export.', 'danger');
      sound('warning');
    }
  };

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      notify('Fichier trop volumineux (8 Mo maximum).', 'danger');
      sound('warning');
      return;
    }
    try {
      const text = await file.text();
      const imported = parseBackup(text);
      openModal({
        type: 'confirm',
        title: 'Importer cette sauvegarde ?',
        message: `${pluralize(imported.transactions.length, 'opération')}, ${pluralize(imported.goals.length, 'projet')} et ${pluralize(imported.budgets.length, 'budget')} seront restaurés. Vos données actuelles seront remplacées. Votre code d’accès actuel est conservé.`,
        confirmLabel: 'Importer la sauvegarde',
        tone: 'primary',
        icon: 'info',
        onConfirm: () => {
          importState(imported);
          notify('Sauvegarde importée');
          sound('unlock');
        },
      });
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Sauvegarde invalide.', 'danger');
      sound('warning');
    }
  };

  const handleResetDemo = () => {
    openModal({
      type: 'confirm',
      title: 'Recharger les données de démonstration ?',
      message:
        'Votre compte actuel sera remplacé par le compte de démonstration. Votre nom, votre devise, votre thème, vos sons et votre code d’accès sont conservés.',
      confirmLabel: 'Recharger la démo',
      tone: 'primary',
      icon: 'info',
      onConfirm: () => {
        resetDemo();
        setPage('dashboard');
        notify('Données de démonstration rechargées', 'info');
      },
    });
  };

  const handleClearAll = () => {
    openModal({
      type: 'confirm',
      title: 'Effacer toutes vos données ?',
      message:
        'Toutes vos opérations, budgets, projets et réglages seront supprimés de cet appareil, y compris le code d’accès. Cette action est irréversible.',
      confirmLabel: 'Tout effacer',
      tone: 'danger',
      icon: 'trash',
      onConfirm: () => {
        clearAll();
        setPage('dashboard');
        notify('Toutes les données ont été effacées', 'info');
        sound('delete');
      },
    });
  };

  return (
    <div className="settings-page">
      <div className="settings-grid">
        <div className="settings-col">
          <motion.section
            className="card settings-card"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="settings-card-head">
              <span className="settings-icon">
                <User size={18} />
              </span>
              <div>
                <h2>Profil</h2>
                <p>Personnalisez votre espace et la devise affichée.</p>
              </div>
            </div>

            <div className="profile-row">
              <Avatar name={nameInput || settings.name} size="lg" />
              <form className="profile-name-form" onSubmit={handleSaveName}>
                <label htmlFor="settings-name">Nom affiché</label>
                <div className="profile-name-row">
                  <input
                    id="settings-name"
                    type="text"
                    maxLength={48}
                    value={nameInput}
                    onChange={(event) => setNameInput(event.target.value)}
                    placeholder="Votre nom"
                  />
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={!nameDirty}
                  >
                    Enregistrer
                  </button>
                </div>
              </form>
            </div>

            <div className="field settings-field">
              <label htmlFor="settings-currency">Devise d’affichage</label>
              <select
                id="settings-currency"
                value={settings.currency}
                onChange={(event) => handleCurrency(event.target.value)}
              >
                {CURRENCIES.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.code} — {item.label}
                  </option>
                ))}
              </select>
              <p className="field-hint">
                Tous les montants s’affichent dans cette devise. Les montants déjà saisis ne sont
                pas convertis.
              </p>
            </div>
          </motion.section>

          <motion.section
            className="card settings-card"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="settings-card-head">
              <span className="settings-icon settings-icon--violet">
                <Sparkles size={18} />
              </span>
              <div>
                <h2>Apparence et sons</h2>
                <p>Choisissez l’ambiance qui vous convient.</p>
              </div>
            </div>

            <div className="setting-row">
              <div className="setting-row-text">
                <strong>Thème</strong>
                <span>Clair, sombre ou identique au réglage de l’appareil.</span>
              </div>
              <div className="theme-switch" role="group" aria-label="Thème de l’application">
                {THEME_OPTIONS.map((option) => {
                  const Icon = option.icon;
                  const active = settings.theme === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      className={`theme-option ${active ? 'is-active' : ''}`}
                      onClick={() => updateSettings({ theme: option.value })}
                      aria-pressed={active}
                    >
                      {active && (
                        <motion.span
                          layoutId="theme-active"
                          className="theme-option-bg"
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        />
                      )}
                      <span className="theme-option-content">
                        <Icon size={15} />
                        {option.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="setting-row setting-row--column">
              <div className="setting-row setting-row--flush">
                <div className="setting-row-text">
                  <strong>Sons d’action</strong>
                  <span>
                    Des tonalités douces pour les ajouts, retraits et objectifs atteints. Aucun son
                    à la navigation.
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.soundEnabled}
                  aria-label="Activer les sons d’action"
                  className={`toggle ${settings.soundEnabled ? 'is-on' : ''}`}
                  onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
                >
                  <motion.span
                    className="toggle-thumb"
                    layout
                    transition={{ type: 'spring', stiffness: 520, damping: 32 }}
                  />
                </button>
              </div>

              {settings.soundEnabled && (
                <div className="sound-controls">
                  <div className="volume-row">
                    <Volume2 size={17} aria-hidden="true" />
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={Math.round(settings.soundVolume * 100)}
                      onChange={(event) =>
                        updateSettings({ soundVolume: Number(event.target.value) / 100 })
                      }
                      aria-label="Volume des sons"
                    />
                    <span>{Math.round(settings.soundVolume * 100)} %</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => sound('income')}
                  >
                    <Play size={14} />
                    Tester
                  </button>
                </div>
              )}
            </div>
          </motion.section>

          <motion.section
            className="card settings-card"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="settings-card-head">
              <span className="settings-icon settings-icon--green">
                <ShieldCheck size={18} />
              </span>
              <div>
                <h2>Sécurité</h2>
                <p>Verrouillez l’ouverture de l’application sur cet appareil.</p>
              </div>
            </div>

            <div className="setting-row">
              <div className="setting-row-text">
                <strong>Code d’accès</strong>
                <span>
                  {pinEnabled
                    ? 'Le code à 4 chiffres est activé. Il sera demandé à chaque ouverture.'
                    : 'Ajoutez un code à 4 chiffres pour protéger l’accès à votre espace.'}
                </span>
              </div>
              <span className={`status-pill ${pinEnabled ? 'is-on' : ''}`}>
                {pinEnabled ? 'Activé' : 'Désactivé'}
              </span>
            </div>

            <div className="security-actions">
              {pinEnabled ? (
                <>
                  <button type="button" className="btn btn-primary btn-sm" onClick={handleLockNow}>
                    <Lock size={15} />
                    Verrouiller maintenant
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => openModal({ type: 'pin-disable' })}
                  >
                    Désactiver le code
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => openModal({ type: 'pin-setup' })}
                >
                  <Lock size={15} />
                  Activer le code
                </button>
              )}
            </div>
            <p className="field-hint">
              Le code reste sur cet appareil et n’est pas inclus dans les sauvegardes. En cas
              d’oubli, seules les données locales peuvent être effacées depuis l’écran de
              verrouillage.
            </p>
          </motion.section>
        </div>

        <div className="settings-col">
          <motion.section
            className="card settings-card"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="settings-card-head">
              <span className="settings-icon settings-icon--amber">
                <FileText size={18} />
              </span>
              <div>
                <h2>Données et sauvegardes</h2>
                <p>Vos informations restent sur cet appareil. Exportez-les quand vous voulez.</p>
              </div>
            </div>

            <div className="data-actions">
              <button type="button" className="data-action" onClick={handleExportBackup}>
                <span className="data-action-icon">
                  <Download size={18} />
                </span>
                <span className="data-action-text">
                  <strong>Exporter la sauvegarde</strong>
                  <small>Un fichier JSON avec toutes vos données, sans votre code d’accès.</small>
                </span>
                <ChevronRight size={17} />
              </button>

              <button
                type="button"
                className="data-action"
                onClick={() => fileInputRef.current?.click()}
              >
                <span className="data-action-icon">
                  <Upload size={18} />
                </span>
                <span className="data-action-text">
                  <strong>Importer une sauvegarde</strong>
                  <small>Restaurez vos données depuis un fichier exporté de Compte Clair.</small>
                </span>
                <ChevronRight size={17} />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="sr-only"
                onChange={handleImportFile}
                aria-label="Choisir une sauvegarde à importer"
              />

              <button type="button" className="data-action" onClick={handleExportCsv}>
                <span className="data-action-icon">
                  <FileText size={18} />
                </span>
                <span className="data-action-text">
                  <strong>Exporter les opérations en CSV</strong>
                  <small>Pour tableur : Excel, Numbers ou LibreOffice.</small>
                </span>
                <ChevronRight size={17} />
              </button>
            </div>

            <div className="data-divider" />

            <div className="setting-row setting-row--flush">
              <div className="setting-row-text">
                <strong>Type de données</strong>
                <span>
                  {isDemo
                    ? 'Vous utilisez actuellement le compte de démonstration.'
                    : 'Vous utilisez vos propres données.'}
                </span>
              </div>
              <span className={`status-pill ${isDemo ? 'is-warn' : 'is-on'}`}>
                {isDemo ? 'Démo' : 'Mes données'}
              </span>
            </div>

            <div className="data-danger-actions">
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleResetDemo}>
                <RotateCcw size={15} />
                Recharger la démo
              </button>
              <button type="button" className="btn btn-ghost-danger btn-sm" onClick={handleClearAll}>
                <Trash2 size={15} />
                Tout effacer
              </button>
            </div>
          </motion.section>

          <motion.section
            className="card about-card"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="about-head">
              <LogoMark size={44} />
              <div>
                <strong>Compte Clair</strong>
                <span>Version {APP_VERSION}</span>
              </div>
            </div>
            <p>
              Votre suivi de compte personnel, pensé pour être clair et agréable. Les données sont
              enregistrées uniquement sur cet appareil, sans connexion bancaire ni serveur.
            </p>
            <div className="about-badges">
              <span>100 % local</span>
              <span>Fonctionne hors ligne</span>
              <span>Sans publicité</span>
            </div>
          </motion.section>
        </div>
      </div>
    </div>
  );
}
