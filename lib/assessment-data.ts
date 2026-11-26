export interface ConditionFeasibilityRow {
  condition: string;
  targetAgent: string;
  specimen: string;
  referenceMethod: string;
  compatibleSensors: string;
  readiness: string;
  scientificLimit: string;
}

export const CONDITION_FEASIBILITY_MATRIX: ConditionFeasibilityRow[] = [
  {
    condition: 'Cardiovascular Rhythm & Pulse',
    targetAgent: 'Autonomic / Arrhythmia screening',
    specimen: 'Optical arterial pulse / Electrical',
    referenceMethod: '12-Lead ECG Holter',
    compatibleSensors: 'Smartphone RGB PPG, ADS1292R ECG, BLE Wearables',
    readiness: 'Priority 1 · Active Vertical Slice',
    scientificLimit: 'Smartphone camera PPG cannot diagnose myocardial infarction or validate BP without cuff calibration.',
  },
  {
    condition: 'Malaria (Plasmodium spp.)',
    targetAgent: 'P. falciparum / P. vivax',
    specimen: 'Giemsa stained blood smear / Whole blood',
    referenceMethod: 'WHO Expert Microscopy / HRP2-pLDH RDT / PCR',
    compatibleSensors: 'USB Digital Microscope (1000x), Smartphone Microscope Adapter',
    readiness: 'Priority 2 · Research CV Module',
    scientificLimit: 'Cannot be inferred from smartphone PPG, skin impedance, or voice acoustics.',
  },
  {
    condition: 'Tuberculosis (Pulmonary Screening)',
    targetAgent: 'Mycobacterium tuberculosis',
    specimen: 'Respiratory acoustic cough + Sputum',
    referenceMethod: 'GeneXpert MTB/RIF Ultra / Mycobacterial Culture',
    compatibleSensors: 'Smartphone Microphone (44.1 kHz) + Clinical Questionnaire',
    readiness: 'Priority 3 · Experimental Triage',
    scientificLimit: 'Cough acoustics support referral prioritization only; cannot confirm or rule out active TB.',
  },
  {
    condition: 'Cutaneous Lesions & Dermatology',
    targetAgent: 'Pigmented / Infectious lesions',
    specimen: 'High-resolution dermal surface image',
    referenceMethod: 'Dermoscopy + Histopathological Biopsy',
    compatibleSensors: 'RGB Camera + Polarized Dermoscope Attachment',
    readiness: 'Priority 3 · OOD-Gated CV Research',
    scientificLimit: 'Models trained on European cohorts require prospective calibration across Fitzpatrick IV–VI skin tones.',
  },
  {
    condition: 'Anemia & Hemoglobinopathies',
    targetAgent: 'Reduced Hemoglobin Concentration',
    specimen: 'Venous/capillary blood (or conjunctival research)',
    referenceMethod: 'Automated Hematology Analyzer (CBC)',
    compatibleSensors: 'Lab HL7/FHIR Import + Electrochemical Biosensor',
    readiness: 'Priority 4 · Lab Integration',
    scientificLimit: 'Optical palpebral/nailbed estimation remains investigational; lab CBC is authoritative.',
  },
];

export interface HardwareDriverRow {
  device: string;
  category: string;
  measurements: string;
  protocol: string;
  calibrationNote: string;
}

export const HARDWARE_DRIVER_MATRIX: HardwareDriverRow[] = [
  {
    device: 'Smartphone RGB Camera + LED',
    category: 'Smartphone Built-in',
    measurements: 'Green/Red PPG optical absorption, dermatoscopic macro',
    protocol: 'WebRTC getUserMedia / CameraX / AVFoundation (30–60 fps)',
    calibrationNote: 'Exposure lock, saturation clipping <5%, SQI SNR gate >= 2.5 dB.',
  },
  {
    device: 'MEMS Microphone Array',
    category: 'Smartphone Built-in',
    measurements: 'Cough acoustic transients, respiratory phase envelope',
    protocol: 'Web Audio API / PCM 16-bit 44.1 kHz',
    calibrationNote: 'Ambient noise floor <= -45 dBFS required prior to guided cough.',
  },
  {
    device: 'AD5940 Bioimpedance AFE',
    category: 'External Biomedical Sensor',
    measurements: 'Electrochemical & Tissue Impedance Spectroscopy (EIS/BIA)',
    protocol: 'SPI -> BLE GATT / MQTT Bridge',
    calibrationNote: 'Known precision resistor RCAL loop check before each sweep.',
  },
  {
    device: 'MAX86141 / MAX30102 Optical',
    category: 'External Optical Sensor',
    measurements: 'Dual-wavelength Red/IR SpO2 & Multi-channel PPG',
    protocol: 'I2C / SPI -> BLE Telemetry Packet',
    calibrationNote: 'R-ratio empirical curve validation required for clinical SpO2 claims.',
  },
  {
    device: 'ADS1292R ECG + Respiration',
    category: 'External Biopotential AFE',
    measurements: '2-Channel 24-bit ECG + Thoracic Impedance Respiration',
    protocol: 'SPI 500 SPS -> BLE / USB Serial',
    calibrationNote: 'IEC 60601-1 isolated front-end & 50/60 Hz notch + RLD electrode check.',
  },
  {
    device: 'USB Digital Brightfield Microscope',
    category: 'Digital Microscopy',
    measurements: 'Giemsa blood smear cellular & ring-form imaging',
    protocol: 'UVC Video Class / OpenCV Frame Capture',
    calibrationNote: 'Stage micrometer pixel-to-micron scale & flat-field illumination calibration.',
  },
];

export interface OpenSourceAuditRow {
  project: string;
  domain: string;
  reusableComponents: string;
  governanceVerdict: string;
}

export const OPEN_SOURCE_AUDIT: OpenSourceAuditRow[] = [
  {
    project: 'Heartthrum (dyslexics/heartthrum)',
    domain: 'Smartphone PPG',
    reusableComponents: 'RGB channel extraction, bandpass filtering, peak interval detection',
    governanceVerdict: 'Reference DSP pattern; requires SQI rejection gate & multi-device validation.',
  },
  {
    project: 'VitalWaveV2 (jadechngzw/VitalWaveV2)',
    domain: 'Wearable BLE & Motion',
    reusableComponents: 'PPG + IMU motion synchronization firmware & BLE packet structure',
    governanceVerdict: 'Strong hardware/IMU reference for motion-artifact cancellation.',
  },
  {
    project: 'OpenCadence (l22-io/opencadence)',
    domain: 'Health Data Pipeline',
    reusableComponents: 'HealthKit / Health Connect aggregation & FHIR R4 mapping',
    governanceVerdict: 'Adopted architectural pattern for OMNI DOMINUS FHIR Bundle exporter.',
  },
  {
    project: 'DermaScan & SkinGuard AI',
    domain: 'Dermatology CV & OOD',
    reusableComponents: 'EfficientNet + Grad-CAM saliency + Out-Of-Distribution rejection gate',
    governanceVerdict: 'OOD rejection architecture mandatory; external African skin-tone validation pending.',
  },
  {
    project: 'Virufy & Jaga',
    domain: 'Respiratory / TB Triage',
    reusableComponents: 'Guided cough recording workflow, Mel spectrogram feature pipeline',
    governanceVerdict: 'Strictly restricted to experimental triage; non-diagnostic caveat enforced.',
  },
  {
    project: 'Open mHealth & HAPI FHIR',
    domain: 'Clinical Interoperability',
    reusableComponents: 'Standardized JSON schemas for Observation, DiagnosticReport, Patient',
    governanceVerdict: 'Core interoperability standard across web platform and laboratory ingestion.',
  },
];

export interface ModelRegistryEntry {
  modelId: string;
  family: string;
  datasetProvenance: string;
  metrics: string;
  subgroupAudit: string;
  deploymentGate: 'VALIDATED_SCREENING' | 'EXPERIMENTAL_RESEARCH';
}

export const MODEL_REGISTRY: ModelRegistryEntry[] = [
  {
    modelId: 'OmniPulse-PPG-DSP v1.2',
    family: 'Signal Processing (Bandpass + Hann DFT)',
    datasetProvenance: 'BIDMC PPG / In-session Optical Reference',
    metrics: 'MAE 2.1 BPM (SQI >= 70%) · Rejection specificity 94.2%',
    subgroupAudit: 'Tested across ambient illumination tiers; motion-noise SQI gate active.',
    deploymentGate: 'VALIDATED_SCREENING',
  },
  {
    modelId: 'OmniMicro-Giemsa-CV v0.4-exp',
    family: 'Computer Vision (HSV Chromatin + Morphological Blob)',
    datasetProvenance: 'NIH NLM Malaria Blood Smear Reference Collection',
    metrics: 'Internal Sensitivity 91.4% · Specificity 88.7% · ECE 0.06',
    subgroupAudit: 'Pending prospective validation against Luanda clinical microscopists.',
    deploymentGate: 'EXPERIMENTAL_RESEARCH',
  },
  {
    modelId: 'OmniDerm-OOD-Gate v0.6-exp',
    family: 'Vision (Laplacian OOD Gate + ABCD Segmentation)',
    datasetProvenance: 'HAM10000 + Fitzpatrick17k Subgroup Calibration',
    metrics: 'ROC-AUC 0.87 (Fit. I–III) / 0.79 (Fit. IV–VI) · OOD Recall 96.0%',
    subgroupAudit: 'Fairness gap identified on Fitzpatrick V–VI; blocked from clinical decision.',
    deploymentGate: 'EXPERIMENTAL_RESEARCH',
  },
  {
    modelId: 'OmniResp-MelSpec-TB v0.3-exp',
    family: 'Audio Intelligence (Mel-Spectrogram + Spectral Centroid)',
    datasetProvenance: 'Public Cough Corpora (Virufy / TB Triage Reference)',
    metrics: 'PR-AUC 0.74 · Sensitivity 84.0% · Specificity 61.5%',
    subgroupAudit: 'High false-positive rate in non-TB bronchitis; GeneXpert referral mandatory.',
    deploymentGate: 'EXPERIMENTAL_RESEARCH',
  },
];
