import { Locale } from './types';

export interface TranslationBundle {
  nav: {
    acquisition: string;
    vision: string;
    pathogen: string;
    matrix: string;
    reports: string;
    exportReport: string;
  };
  ribbon: {
    cohortLabel: string;
    epistemicRule: string;
    themeLight: string;
    themeDark: string;
  };
  acquisition: {
    title: string;
    subtitle: string;
    liveCameraBtn: string;
    stopStreamBtn: string;
    syntheticBtn: string;
    saveSessionBtn: string;
    savedNotice: string;
    originMeasured: string;
    originSynthetic: string;
    ppgWaveformTitle: string;
    fftSpectrumTitle: string;
    hrLabel: string;
    ibiLabel: string;
    hrvLabel: string;
    sqiLabel: string;
    piLabel: string;
    snrLabel: string;
    syntheticControlsTitle: string;
    refBpmLabel: string;
    motionNoiseLabel: string;
    respModLabel: string;
    cameraHint: string;
    cameraError: string;
    respTitle: string;
    respSubtitle: string;
    startMicBtn: string;
    stopMicBtn: string;
    syntheticCoughBtn: string;
    coughCaveat: string;
  };
  vision: {
    title: string;
    subtitle: string;
    smearSpecimen: string;
    dermSpecimen: string;
    uploadLabel: string;
    layerOriginal: string;
    layerSegmented: string;
    layerGradCam: string;
    simulateBlurBtn: string;
    resetOpticsBtn: string;
    oodPassed: string;
    oodRejected: string;
    epistemicNotice: string;
  };
  pathogen: {
    title: string;
    subtitle: string;
    pillarPhysio: string;
    pillarClinical: string;
    pillarLab: string;
    pillarEpi: string;
    syncFromPpgBtn: string;
    saveAssessmentBtn: string;
    radarTitle: string;
    whatMeasured: string;
    whatSuspected: string;
    whatUnknown: string;
    confirmatoryTitle: string;
    emergencyOverrideLabel: string;
  };
  matrix: {
    title: string;
    subtitle: string;
    tabFeasibility: string;
    tabHardware: string;
    tabOpenSource: string;
    tabModelRegistry: string;
  };
  reports: {
    title: string;
    subtitle: string;
    sessionsListTitle: string;
    technicalReportTab: string;
    fhirBundleTab: string;
    printPdfBtn: string;
    downloadMdBtn: string;
    downloadFhirBtn: string;
    noSessions: string;
  };
}

export const TRANSLATIONS: Record<Locale, TranslationBundle> = {
  pt: {
    nav: {
      acquisition: 'Aquisição de Sinais',
      vision: 'Microscopia & Visão',
      pathogen: 'Motor de Evidência',
      matrix: 'Matriz Científica',
      reports: 'Relatórios & FHIR',
      exportReport: 'Exportar Relatório',
    },
    ribbon: {
      cohortLabel: 'Coorte: Luanda-Field-01 · Participante #OD-2026-041',
      epistemicRule: 'Regra Científica: Separa Sinal Medido · Triagem Experimental · Confirmação Laboratorial',
      themeLight: 'Modo Claro',
      themeDark: 'Modo Escuro',
    },
    acquisition: {
      title: 'OMNI PULSE & RESPIRA — Aquisição Biomédica Multimodal',
      subtitle: 'Pipeline vertical: Câmara / Microfone → Extracção Óptica & Acústica → Controlo de Qualidade (SQI) → Espectroscopia FFT → Registo Clínico.',
      liveCameraBtn: 'Iniciar Câmara PPG',
      stopStreamBtn: 'Parar Aquisição',
      syntheticBtn: 'Usar Referência Sintética',
      saveSessionBtn: 'Guardar Sessão no Registo',
      savedNotice: 'Sessão guardada no servidor e disponível em Relatórios & FHIR.',
      originMeasured: '● HARDWARE AO VIVO (Câmara RGB)',
      originSynthetic: '▲ DADOS SINTÉTICOS DE REFERÊNCIA (Não é medição humana real)',
      ppgWaveformTitle: 'Forma de Onda PPG em Tempo Real (Canal Verde / Vermelho Filtrado 0.7–3.5 Hz)',
      fftSpectrumTitle: 'Densidade Espectral de Potência (FFT Cardíaca)',
      hrLabel: 'Frequência Cardíaca',
      ibiLabel: 'Intervalo IBI',
      hrvLabel: 'Variabilidade RMSSD',
      sqiLabel: 'Qualidade do Sinal (SQI)',
      piLabel: 'Índice de Perfusão',
      snrLabel: 'Relação Sinal-Ruído',
      syntheticControlsTitle: 'Parâmetros do Gerador Sintético Calibrado',
      refBpmLabel: 'Frequência Cardíaca Alvo',
      motionNoiseLabel: 'Artefacto de Movimento (Teste de Rejeição SQI)',
      respModLabel: 'Modulação Respiratória (RSA)',
      cameraHint: 'Coloque a ponta do dedo sobre a lente da câmara com iluminação ambiente estável ou utilize o gerador sintético calibrado.',
      cameraError: 'Câmara indisponível ou permissão negada neste navegador. A operar em modo de Referência Sintética.',
      respTitle: 'OMNI RESPIRA — Análise Espectral de Tosse & Áudio Respiratório',
      respSubtitle: 'Aquisição via Web Audio API com espectrograma Mel experimental. Triagem acústica não confirma nem exclui tuberculose.',
      startMicBtn: 'Iniciar Microfone',
      stopMicBtn: 'Parar Microfone',
      syntheticCoughBtn: 'Simular Evento de Tosse',
      coughCaveat: 'Aviso Científico: Alterações acústicas são indicadores experimentais de triagem; o diagnóstico de tuberculose requer GeneXpert/PCR ou cultura.',
    },
    vision: {
      title: 'OMNI MICRO & VISION — Microscopia Digital e Dermatoscopia Segura',
      subtitle: 'Segmentação óptica em Canvas, detecção de candidatos parasitários (esfregaço Giemsa) e portão de rejeição Out-Of-Distribution (SkinGuard).',
      smearSpecimen: 'Esfregaço Sanguíneo Malária (Giemsa 1000x)',
      dermSpecimen: 'Lesão Cutânea (Dermatoscopia Fitzpatrick V)',
      uploadLabel: 'Carregar Imagem Própria',
      layerOriginal: 'Óptica Original',
      layerSegmented: 'Segmentação & Candidatos',
      layerGradCam: 'Mapa de Activação (Grad-CAM)',
      simulateBlurBtn: 'Simular Desfocagem (Teste OOD)',
      resetOpticsBtn: 'Repor Óptica Calibrada',
      oodPassed: '● CONTROLO ÓPTICO APROVADO',
      oodRejected: '✖ REJEITADO PELO PORTÃO OOD (Qualidade Insuficiente)',
      epistemicNotice: 'A detecção assistida por visão computacional apoia a priorização de leitura; a confirmação parasitológica exige microscopia pericial ou TDR/PCR.',
    },
    pathogen: {
      title: 'Pathogen Evidence Engine & Triagem Clínica',
      subtitle: 'Cruza evidência fisiológica, clínica, laboratorial e epidemiológica sem inferir agentes patogénicos a partir de sinais inespecíficos.',
      pillarPhysio: '1. Evidência Fisiológica',
      pillarClinical: '2. Evidência Clínica',
      pillarLab: '3. Evidência Laboratorial',
      pillarEpi: '4. Contexto Epidemiológico',
      syncFromPpgBtn: 'Importar Último PPG',
      saveAssessmentBtn: 'Guardar Avaliação de Evidência',
      radarTitle: 'Calibração Tetradimensional de Evidência',
      whatMeasured: 'O que foi efectivamente medido',
      whatSuspected: 'Padrões sob investigação',
      whatUnknown: 'O que os sensores NÃO conseguem determinar',
      confirmatoryTitle: 'Via de Confirmação Laboratorial Recomendada',
      emergencyOverrideLabel: 'Regra de Segurança Activa: Sinais de alarme clínico sobrepõem-se a leituras normais de sensores.',
    },
    matrix: {
      title: 'Avaliação de Exequibilidade PhD, Hardware & Governança Regulamentar',
      subtitle: 'Documentação viva dos entregáveis de engenharia: matriz de doenças, drivers de biossensores, auditoria open-source e registo de modelos SaMD.',
      tabFeasibility: 'Matriz de Doenças',
      tabHardware: 'Sensores & Hardware',
      tabOpenSource: 'Dependências Open-Source',
      tabModelRegistry: 'Registo de Modelos & SaMD',
    },
    reports: {
      title: 'Histórico Longitudinal, Relatório Técnico & Interoperabilidade HL7 FHIR R4',
      subtitle: 'Rastreabilidade completa de cada medição ao sensor, calibração, limitações científicas e exportação clínica padronizada.',
      sessionsListTitle: 'Sessões Registadas',
      technicalReportTab: 'Relatório Técnico Científico',
      fhirBundleTab: 'Bundle HL7 FHIR R4 (JSON)',
      printPdfBtn: 'Imprimir / Guardar PDF',
      downloadMdBtn: 'Descarregar Markdown',
      downloadFhirBtn: 'Descarregar FHIR JSON',
      noSessions: 'Sem sessões registadas.',
    },
  },
  en: {
    nav: {
      acquisition: 'Signal Acquisition',
      vision: 'Microscopy & Vision',
      pathogen: 'Pathogen Engine',
      matrix: 'Scientific Matrix',
      reports: 'Reports & FHIR',
      exportReport: 'Export Report',
    },
    ribbon: {
      cohortLabel: 'Cohort: Luanda-Field-01 · Participant #OD-2026-041',
      epistemicRule: 'Scientific Rule: Separates Measured Signal · Experimental Screening · Lab Confirmation',
      themeLight: 'Light Mode',
      themeDark: 'Dark Mode',
    },
    acquisition: {
      title: 'OMNI PULSE & RESPIRA — Multimodal Biomedical Acquisition',
      subtitle: 'Vertical slice: Camera / Microphone → Optical & Acoustic Extraction → Signal Quality Gate (SQI) → FFT Spectroscopy → Clinical Record.',
      liveCameraBtn: 'Start PPG Camera',
      stopStreamBtn: 'Stop Acquisition',
      syntheticBtn: 'Use Synthetic Reference',
      saveSessionBtn: 'Save Session to Record',
      savedNotice: 'Session persisted on server and available in Reports & FHIR.',
      originMeasured: '● LIVE HARDWARE (RGB Camera)',
      originSynthetic: '▲ SYNTHETIC REFERENCE DATA (Not a live human measurement)',
      ppgWaveformTitle: 'Real-Time PPG Waveform (Green / Red Channel Bandpass 0.7–3.5 Hz)',
      fftSpectrumTitle: 'Power Spectral Density (Cardiac FFT)',
      hrLabel: 'Heart Rate',
      ibiLabel: 'Mean IBI',
      hrvLabel: 'HRV RMSSD',
      sqiLabel: 'Signal Quality (SQI)',
      piLabel: 'Perfusion Index',
      snrLabel: 'Signal-to-Noise Ratio',
      syntheticControlsTitle: 'Calibrated Synthetic Reference Parameters',
      refBpmLabel: 'Target Heart Rate',
      motionNoiseLabel: 'Motion Artifact (SQI Rejection Test)',
      respModLabel: 'Respiratory Modulation (RSA)',
      cameraHint: 'Place fingertip gently over camera lens under steady illumination, or use the calibrated synthetic reference stream.',
      cameraError: 'Camera unavailable or permission denied in browser. Running calibrated Synthetic Reference mode.',
      respTitle: 'OMNI RESPIRA — Cough & Respiratory Spectral Intelligence',
      respSubtitle: 'Live Web Audio API spectrogram with experimental acoustic feature extraction. Cannot confirm or exclude tuberculosis.',
      startMicBtn: 'Start Microphone',
      stopMicBtn: 'Stop Microphone',
      syntheticCoughBtn: 'Inject Reference Cough Burst',
      coughCaveat: 'Scientific Caveat: Acoustic patterns are experimental triage indicators only; tuberculosis diagnosis requires GeneXpert/PCR or culture.',
    },
    vision: {
      title: 'OMNI MICRO & VISION — Digital Microscopy & Safe Dermoscopy',
      subtitle: 'Canvas optical segmentation, malaria parasite candidate detection (Giemsa smear), and SkinGuard Out-Of-Distribution rejection gate.',
      smearSpecimen: 'Malaria Blood Smear (Giemsa 1000x)',
      dermSpecimen: 'Skin Lesion (Fitzpatrick V Dermoscopy)',
      uploadLabel: 'Upload Custom Specimen',
      layerOriginal: 'Original Optics',
      layerSegmented: 'Segmentation & Candidates',
      layerGradCam: 'Activation Map (Grad-CAM)',
      simulateBlurBtn: 'Simulate Defocus (OOD Test)',
      resetOpticsBtn: 'Reset Calibrated Optics',
      oodPassed: '● OPTICAL QC PASSED',
      oodRejected: '✖ REJECTED BY OOD GATE (Insufficient Quality)',
      epistemicNotice: 'Computer-vision candidate flagging supports prioritization; parasitological confirmation requires expert microscopy or RDT/PCR.',
    },
    pathogen: {
      title: 'Pathogen Evidence Engine & Clinical Triage',
      subtitle: 'Cross-references physiological, clinical, laboratory, and epidemiological pillars without claiming pathogen presence from nonspecific signals.',
      pillarPhysio: '1. Physiological Evidence',
      pillarClinical: '2. Clinical Evidence',
      pillarLab: '3. Laboratory Evidence',
      pillarEpi: '4. Epidemiological Context',
      syncFromPpgBtn: 'Sync Latest PPG',
      saveAssessmentBtn: 'Save Evidence Assessment',
      radarTitle: 'Four-Pillar Evidence Calibration',
      whatMeasured: 'What was actually measured',
      whatSuspected: 'Patterns under investigation',
      whatUnknown: 'What sensors CANNOT determine',
      confirmatoryTitle: 'Recommended Confirmatory Lab Pathway',
      emergencyOverrideLabel: 'Safety Invariant Active: Emergency clinical red flags override normal sensor readings.',
    },
    matrix: {
      title: 'PhD Feasibility Matrix, Biosensor Hardware & Regulatory Governance',
      subtitle: 'Living engineering documentation: disease feasibility matrix, external hardware drivers, open-source audit, and SaMD model registry.',
      tabFeasibility: 'Condition Feasibility',
      tabHardware: 'Sensors & Hardware',
      tabOpenSource: 'Open-Source Audit',
      tabModelRegistry: 'Model Registry & SaMD',
    },
    reports: {
      title: 'Longitudinal History, Technical Report & HL7 FHIR R4 Interoperability',
      subtitle: 'Full measurement provenance traceable to sensor, calibration, scientific limitations, and clinical standard export.',
      sessionsListTitle: 'Recorded Sessions',
      technicalReportTab: 'Scientific Technical Report',
      fhirBundleTab: 'HL7 FHIR R4 Bundle (JSON)',
      printPdfBtn: 'Print / Save PDF',
      downloadMdBtn: 'Download Markdown',
      downloadFhirBtn: 'Download FHIR JSON',
      noSessions: 'No recorded sessions.',
    },
  },
  fr: {
    nav: {
      acquisition: 'Acquisition Signaux',
      vision: 'Microscopie & Vision',
      pathogen: 'Moteur Pathogène',
      matrix: 'Matrice Scientifique',
      reports: 'Rapports & FHIR',
      exportReport: 'Exporter Rapport',
    },
    ribbon: {
      cohortLabel: 'Cohorte : Luanda-Field-01 · Participant #OD-2026-041',
      epistemicRule: 'Règle Scientifique : Sépare Signal Mesuré · Dépistage Expérimental · Confirmation Labo',
      themeLight: 'Mode Clair',
      themeDark: 'Mode Sombre',
    },
    acquisition: {
      title: 'OMNI PULSE & RESPIRA — Acquisition Biomédicale Multimodale',
      subtitle: 'Pipeline vertical : Caméra / Microphone → Extraction Optique & Acoustique → Contrôle Qualité (SQI) → FFT → Dossier Clinique.',
      liveCameraBtn: 'Démarrer Caméra PPG',
      stopStreamBtn: 'Arrêter Acquisition',
      syntheticBtn: 'Référence Synthétique',
      saveSessionBtn: 'Enregistrer la Session',
      savedNotice: 'Session enregistrée et disponible dans Rapports & FHIR.',
      originMeasured: '● MATÉRIEL EN DIRECT (Caméra RGB)',
      originSynthetic: '▲ DONNÉES SYNTHÉTIQUES DE RÉFÉRENCE (Non humain)',
      ppgWaveformTitle: 'Onde PPG en Temps Réel (Canal Vert/Rouge Filtré 0.7–3.5 Hz)',
      fftSpectrumTitle: 'Densité Spectrale de Puissance (FFT Cardiaque)',
      hrLabel: 'Fréquence Cardiaque',
      ibiLabel: 'Intervalle IBI',
      hrvLabel: 'VFC RMSSD',
      sqiLabel: 'Qualité du Signal (SQI)',
      piLabel: 'Indice de Perfusion',
      snrLabel: 'Rapport Signal/Bruit',
      syntheticControlsTitle: 'Paramètres du Générateur Synthétique Calibré',
      refBpmLabel: 'Fréquence Cible',
      motionNoiseLabel: 'Artefact de Mouvement (Test Rejet SQI)',
      respModLabel: 'Modulation Respiratoire (ASR)',
      cameraHint: 'Placez le doigt sur la caméra sous lumière stable ou utilisez le flux de référence synthétique calibré.',
      cameraError: 'Caméra indisponible dans ce navigateur. Bascule vers Référence Synthétique.',
      respTitle: 'OMNI RESPIRA — Analyse Spectrale Respiratoire & Toux',
      respSubtitle: 'Spectrogramme expérimental via Web Audio API. Ne confirme ni n’exclut la tuberculose.',
      startMicBtn: 'Démarrer Microphone',
      stopMicBtn: 'Arrêter Microphone',
      syntheticCoughBtn: 'Simuler Épisode de Toux',
      coughCaveat: 'Avertissement : Les signatures acoustiques sont expérimentales ; le diagnostic TB requiert GeneXpert/PCR ou culture.',
    },
    vision: {
      title: 'OMNI MICRO & VISION — Microscopie Numérique & Dermoscopie',
      subtitle: 'Segmentation Canvas, détection de candidats parasitaires (frottis Giemsa) et porte de rejet Out-Of-Distribution (SkinGuard).',
      smearSpecimen: 'Frottis Sanguin Paludisme (Giemsa 1000x)',
      dermSpecimen: 'Lésion Cutanée (Dermoscopie Fitzpatrick V)',
      uploadLabel: 'Importer une Image',
      layerOriginal: 'Optique Originale',
      layerSegmented: 'Segmentation & Candidats',
      layerGradCam: 'Carte d’Activation (Grad-CAM)',
      simulateBlurBtn: 'Simuler Flou (Test OOD)',
      resetOpticsBtn: 'Réinitialiser Optique',
      oodPassed: '● CONTRÔLE OPTIQUE VALIDÉ',
      oodRejected: '✖ REJETÉ PAR LA PORTE OOD (Qualité Insuffisante)',
      epistemicNotice: 'L’assistance par vision par ordinateur priorise la lecture ; la confirmation exige microscopie experte ou TDR/PCR.',
    },
    pathogen: {
      title: 'Pathogen Evidence Engine & Triage Clinique',
      subtitle: 'Croise les preuves physiologiques, cliniques, biologiques et épidémiologiques sans conclure à un pathogène sur signes non spécifiques.',
      pillarPhysio: '1. Preuve Physiologique',
      pillarClinical: '2. Preuve Clinique',
      pillarLab: '3. Preuve Biologique',
      pillarEpi: '4. Contexte Épidémiologique',
      syncFromPpgBtn: 'Importer Dernier PPG',
      saveAssessmentBtn: 'Enregistrer l’Évaluation',
      radarTitle: 'Calibration des Preuves sur 4 Axes',
      whatMeasured: 'Ce qui a été mesuré',
      whatSuspected: 'Motifs sous investigation',
      whatUnknown: 'Ce que les capteurs NE savent PAS',
      confirmatoryTitle: 'Parcours de Confirmation Biologique Recommandé',
      emergencyOverrideLabel: 'Règle de Sécurité : Les signes d’alarme clinique priment sur les capteurs normaux.',
    },
    matrix: {
      title: 'Matrice de Faisabilité PhD, Capteurs & Gouvernance Réglementaire',
      subtitle: 'Matrice des pathologies, pilotes de biocapteurs, audit open-source et registre des modèles SaMD.',
      tabFeasibility: 'Faisabilité Pathologies',
      tabHardware: 'Capteurs & Matériel',
      tabOpenSource: 'Audit Open-Source',
      tabModelRegistry: 'Registre Modèles & SaMD',
    },
    reports: {
      title: 'Historique Longitudinal, Rapport Technique & HL7 FHIR R4',
      subtitle: 'Traçabilité complète vers le capteur, la calibration, les limites scientifiques et l’export FHIR.',
      sessionsListTitle: 'Sessions Enregistrées',
      technicalReportTab: 'Rapport Technique Scientifique',
      fhirBundleTab: 'Bundle HL7 FHIR R4 (JSON)',
      printPdfBtn: 'Imprimer / PDF',
      downloadMdBtn: 'Télécharger Markdown',
      downloadFhirBtn: 'Télécharger FHIR JSON',
      noSessions: 'Aucune session enregistrée.',
    },
  },
  es: {
    nav: {
      acquisition: 'Adquisición Señales',
      vision: 'Microscopía & Visión',
      pathogen: 'Motor Patógeno',
      matrix: 'Matriz Científica',
      reports: 'Informes & FHIR',
      exportReport: 'Exportar Informe',
    },
    ribbon: {
      cohortLabel: 'Cohorte: Luanda-Field-01 · Participante #OD-2026-041',
      epistemicRule: 'Regla Científica: Separa Señal Medida · Cribado Experimental · Confirmación Lab',
      themeLight: 'Modo Claro',
      themeDark: 'Modo Oscuro',
    },
    acquisition: {
      title: 'OMNI PULSE & RESPIRA — Adquisición Biomédica Multimodal',
      subtitle: 'Flujo vertical: Cámara / Micrófono → Extracción Óptica y Acústica → Control de Calidad (SQI) → Espectro FFT → Registro Clínico.',
      liveCameraBtn: 'Iniciar Cámara PPG',
      stopStreamBtn: 'Detener Adquisición',
      syntheticBtn: 'Usar Referencia Sintética',
      saveSessionBtn: 'Guardar Sesión',
      savedNotice: 'Sesión guardada en servidor y disponible en Informes & FHIR.',
      originMeasured: '● HARDWARE EN VIVO (Cámara RGB)',
      originSynthetic: '▲ DATOS SINTÉTICOS DE REFERENCIA (No medición humana)',
      ppgWaveformTitle: 'Onda PPG en Tiempo Real (Canal Verde/Rojo Filtrado 0.7–3.5 Hz)',
      fftSpectrumTitle: 'Densidad Espectral de Potencia (FFT Cardíaca)',
      hrLabel: 'Frecuencia Cardíaca',
      ibiLabel: 'Intervalo IBI',
      hrvLabel: 'VFC RMSSD',
      sqiLabel: 'Calidad de Señal (SQI)',
      piLabel: 'Índice de Perfusión',
      snrLabel: 'Relación Señal-Ruido',
      syntheticControlsTitle: 'Parámetros del Generador Sintético Calibrado',
      refBpmLabel: 'Frecuencia Cardíaca Objetivo',
      motionNoiseLabel: 'Artefacto de Movimiento (Prueba Rechazo SQI)',
      respModLabel: 'Modulación Respiratoria (ASR)',
      cameraHint: 'Coloque la yema del dedo sobre la lente con iluminación estable o utilice la referencia sintética calibrada.',
      cameraError: 'Cámara no disponible en este navegador. Operando en modo de Referencia Sintética.',
      respTitle: 'OMNI RESPIRA — Análisis Espectral de Tos y Audio Respiratorio',
      respSubtitle: 'Espectrograma experimental vía Web Audio API. El cribado acústico no confirma ni descarta tuberculosis.',
      startMicBtn: 'Iniciar Micrófono',
      stopMicBtn: 'Detener Micrófono',
      syntheticCoughBtn: 'Simular Evento de Tos',
      coughCaveat: 'Aviso Científico: Patrones acústicos son experimentales; el diagnóstico de TB requiere GeneXpert/PCR o cultivo.',
    },
    vision: {
      title: 'OMNI MICRO & VISION — Microscopía Digital y Dermatoscopía Segura',
      subtitle: 'Segmentación óptica en Canvas, detección de candidatos de malaria (frotis Giemsa) y compuerta de rechazo Out-Of-Distribution (SkinGuard).',
      smearSpecimen: 'Frotis Sanguíneo Malaria (Giemsa 1000x)',
      dermSpecimen: 'Lesión Cutánea (Dermatoscopía Fitzpatrick V)',
      uploadLabel: 'Subir Imagen Propia',
      layerOriginal: 'Óptica Original',
      layerSegmented: 'Segmentación & Candidatos',
      layerGradCam: 'Mapa de Activación (Grad-CAM)',
      simulateBlurBtn: 'Simular Desenfoque (Test OOD)',
      resetOpticsBtn: 'Restablecer Óptica',
      oodPassed: '● CONTROL ÓPTICO APROBADO',
      oodRejected: '✖ RECHAZADO POR COMPUERTA OOD (Calidad Insuficiente)',
      epistemicNotice: 'La visión por computador asiste la priorización; la confirmación parasitológica exige microscopía experta o TDR/PCR.',
    },
    pathogen: {
      title: 'Pathogen Evidence Engine & Triaje Clínico',
      subtitle: 'Cruza evidencia fisiológica, clínica, laboratorial y epidemiológica sin inferir patógenos a partir de señales inespecíficas.',
      pillarPhysio: '1. Evidencia Fisiológica',
      pillarClinical: '2. Evidencia Clínica',
      pillarLab: '3. Evidencia Laboratorial',
      pillarEpi: '4. Contexto Epidemiológico',
      syncFromPpgBtn: 'Importar Último PPG',
      saveAssessmentBtn: 'Guardar Evaluación',
      radarTitle: 'Calibración Tetradimensional de Evidencia',
      whatMeasured: 'Lo que se midió realmente',
      whatSuspected: 'Patrones bajo investigación',
      whatUnknown: 'Lo que los sensores NO pueden saber',
      confirmatoryTitle: 'Ruta de Confirmación Laboratorial Recomendada',
      emergencyOverrideLabel: 'Regla de Seguridad: Signos de alarma clínica anulan lecturas normales de sensores.',
    },
    matrix: {
      title: 'Matriz de Viabilidad PhD, Hardware de Biosensores y Gobernanza',
      subtitle: 'Matriz de enfermedades, controladores de biosensores, auditoría open-source y registro de modelos SaMD.',
      tabFeasibility: 'Viabilidad Patologías',
      tabHardware: 'Sensores y Hardware',
      tabOpenSource: 'Auditoría Open-Source',
      tabModelRegistry: 'Registro Modelos y SaMD',
    },
    reports: {
      title: 'Historial Longitudinal, Informe Técnico e Interoperabilidad HL7 FHIR R4',
      subtitle: 'Trazabilidad completa al sensor, calibración, limitaciones científicas y exportación clínica estándar.',
      sessionsListTitle: 'Sesiones Registradas',
      technicalReportTab: 'Informe Técnico Científico',
      fhirBundleTab: 'Bundle HL7 FHIR R4 (JSON)',
      printPdfBtn: 'Imprimir / Guardar PDF',
      downloadMdBtn: 'Descargar Markdown',
      downloadFhirBtn: 'Descargar FHIR JSON',
      noSessions: 'Sin sesiones registradas.',
    },
  },
};
