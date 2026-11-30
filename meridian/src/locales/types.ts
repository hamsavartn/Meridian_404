// ============================================================
// MERIDIAN LISTENING STATION 07 — Trilingual Type Contract
// Supports English (en), Tamil (ta), Hindi (hi) cleanly with zero missing keys.
// ============================================================

export type LocaleCode = 'en' | 'ta' | 'hi';

export interface AnatomyPartCopy {
  id: string;
  stageNumber: number;
  name: string;
  subsystemRole: string;
  explanation: string;
  signalPath: string;
  inOut: string;
  materialSpec: string;
  principle: string;
  electricalSpec: string;
  failureMode: string;
  benchCheck: string;
}

export interface SignalChainStageCopy {
  id: string;
  partId: string;
  title: string;
  stageTag: string;
  principle: string;
  stageRole: string;
}

export interface MeridianDictionary {
  langNameNative: string;
  audio: {
    soundOff: string;
    soundOn: string;
    soundUnavailable: string;
    soundHelper: string;
    ariaEnable: string;
    ariaMute: string;
    mixerBtn: string;
    mixerOpenLabel: string;
    mixerCloseLabel: string;
    mixerTitle: string;
    mixerScoreLabel: string;
    mixerReceiverLabel: string;
    mixerVoiceLabel: string;
    mixerMasterMuteBtn: string;
    mixerMasterEnableBtn: string;
    mixerLayerMuted: string;
    mixerDuckingActive: string;
    voiceDeckHeading: string;
    voiceFallbackNotice: string;
    voiceFragments: Array<{
      id: 'watch-01' | 'watch-02' | 'watch-03';
      label: string;
      durationLabel: string;
      transcript: string;
    }>;
  };
  nav: {
    brandTitle: string;
    brandSub: string;
    home: string;
    observatory: string;
    archive: string;
    research: string;
    fieldNotes: string;
    skipToContent: string;
    languageLabel: string;
  };
  footer: {
    stationTitle: string;
    stationDesc: string;
    routesHeading: string;
    routeHome: string;
    routeObservatory: string;
    routeArchive: string;
    routeResearch: string;
    routeFieldNotes: string;
    systemHeading: string;
    systemBand: string;
    systemEvent: string;
    systemWorld: string;
    disclosure: string;
  };
  home: {
    statusBadge: string;
    heroTitle: string;
    heroLead: string;
    ctaArchive: string;
    ctaLab: string;
    metricFLabel: string;
    metricFSub: string;
    metricDipLabel: string;
    metricDipSub: string;
    metricBandLabel: string;
    metricBandSub: string;
    metricCatalogLabel: string;
    metricCatalogSub: string;
    featuredHeading: string;
    featuredDate: string;
    featuredClass: string;
    featuredObserver: string;
    featuredLink: string;
    dispatchesHeading: string;
    dispatchesAll: string;
    readLog: string;
    launchpadTitle: string;
    launchpadBody: string;
    launchpadCta: string;
  };
  observatory: {
    kicker: string;
    title: string;
    coordsLine: string;
    facilityHeading: string;
    facilityP1: string;
    facilityP2: string;
    timelineHeading: string;
    recordLink: string;
    instrumentsHeading: string;
    personnelHeading: string;
  };
  archive: {
    kicker: string;
    title: string;
    subline: string;
    searchLabel: string;
    searchPlaceholder: string;
    catLabel: string;
    classLabel: string;
    eraLabel: string;
    sortLabel: string;
    matchingCount: string;
    readEntry: string;
    allOption: string;
    sortNewest: string;
    sortOldest: string;
    sortAnomaly: string;
  };
  fieldNotes: {
    kicker: string;
    title: string;
    subline: string;
    readLog: string;
    allTypes: string;
  };
  research: {
    kicker: string;
    title: string;
    subline: string;
    labBadge: string;
    labTitle: string;
    labLead: string;
    tracksHeading: string;
    disclosureTitle: string;
    disclosureBody: string;
  };
  globe: {
    modelBanner: string;
    resetView: string;
    pauseLab: string;
    resumeLab: string;
    particlesLegend: string;
    standoffLabel: string;
    pressureLabel: string;
    pitchLabel: string;
    speedLabel: string;
    countLabel: string;
    speciesLabel: string;
    speciesAll: string;
    speciesElectron: string;
    speciesProton: string;
    imfAndProbe: string;
    togglesLabel: string;
    toggleFieldLines: string;
    toggleTrails: string;
    toggleMagnetopause: string;
    toggleRotation: string;
    viewNearEarth: string;
    viewGlobal: string;
    viewEquatorial: string;
    viewPolar: string;
    viewTail: string;
    probeLabel: string;
    selectedParticleLabel: string;
    clickEarthHint: string;
    staticFallbackCaption: string;
    previewCaption: string;
    openLabCta: string;
    scaleDisclaimer: string;
    axesLegend: string;
    streamlinesNote: string;
    recordLink: string;
  };
  notFound: {
    pageTitle: string;
    statusBadge: string;
    plainExplanation: string;
    requestedPathLabel: string;
    returnHome: string;
    simDisclaimer: string;
    arrival: {
      badge: string;
      statusText: string;
      skipBtn: string;
    };
    tabs: {
      tuning: string;
      anatomy: string;
      transmission: string;
    };
    receiver: {
      bayLabel: string;
      statusStatic: string;
      statusNear: string;
      statusLocked: string;
      view3D: string;
      viewSchematic: string;
      presetReset: string;
      presetFront: string;
      presetSide: string;
      presetRear: string;
      presetDetail: string;
      dragHint: string;
      freqDialLabel: string;
      notchLabel: string;
      snrLabel: string;
      carrierLabel: string;
      noiseLabel: string;
      freqErrorLabel: string;
      qualityLabel: string;
      stageLabel: string;
      stage1Title: string;
      stage2Title: string;
      stage3Title: string;
      difficultyAssisted: string;
      difficultyStandard: string;
      difficultyExpert: string;
      modeLabel: string;
      bwLabel: string;
      bwWide: string;
      bwMed: string;
      bwNarrow: string;
      fineVernierLabel: string;
      rfGainLabel: string;
      afGainLabel: string;
      agcLabel: string;
      clippingAlert: string;
      crcLabel: string;
      crcPass: string;
      crcFail: string;
      flywheelAria: string;
      sliderAria: string;
      btnSweep: string;
      btnSweeping: string;
      btnLock: string;
      btnCleanSync: string;
      btnDecode: string;
      btnDecoding: string;
      btnFindCarrier: string;
      btnAutoRecover: string;
      btnReset: string;
      btnReplay: string;
      btnAudioMuted: string;
      btnAudioActive: string;
      btnHint: string;
      hintPrefix: string;
      achievementsTitle: string;
      badgeCarrier: string;
      badgeClean: string;
      badgeDecoded: string;
      badgeBeacon: string;
      badgeExpert: string;
    };
    signalChain: {
      heading: string;
      subtitle: string;
      beforeLabel: string;
      afterLabel: string;
      openAnatomyBtn: string;
      freqPlanLabel: string;
      dspDisclosure: string;
      stages: SignalChainStageCopy[];
    };
    waterfall: {
      title: string;
      carrierRidge: string;
      scopeLabel: string;
      noiseFloor: string;
      spectrogramLabel: string;
      tunerMarker: string;
    };
    timeline: {
      title: string;
      legibility: string;
      stage1Confidence: string;
      stage2Confidence: string;
      stage3Confidence: string;
      stage4Confidence: string;
      stage5Confidence: string;
    };
    anatomy: {
      introTitle: string;
      introLead: string;
      scrollCue: string;
      progressRailLabel: string;
      stageOf: string;
      signalPathLabel: string;
      ioLabel: string;
      materialLabel: string;
      principleLabel: string;
      electricalLabel: string;
      failureLabel: string;
      benchCheckLabel: string;
      btnIsolate: string;
      btnContext: string;
      btnPrev: string;
      btnNext: string;
      btnReassemble: string;
      accessibleListHeading: string;
      parts: [
        AnatomyPartCopy,
        AnatomyPartCopy,
        AnatomyPartCopy,
        AnatomyPartCopy,
        AnatomyPartCopy,
        AnatomyPartCopy,
        AnatomyPartCopy,
        AnatomyPartCopy,
        AnatomyPartCopy,
        AnatomyPartCopy
      ];
    };
    transmission: {
      sectionWaterfall: string;
      sectionTimeline: string;
      sectionJournal: string;
      sectionDossier: string;
      sectionHidden: string;
      sectionWayBack: string;
      capturedKicker: string;
      watchKicker: string;
      epochLabel: string;
      operatorLabel: string;
      fieldLabel: string;
      classLabel: string;
      statusLabel: string;
      statusCoherent: string;
      statusWaiting: string;
      promptLockedMessage: string;
      unlockSecretBtn: string;
      lockedSecretBtn: string;
      secretCadenceHeading: string;
      secretDecodedText: string;
      suggestedHeading: string;
      browseArchive: string;
      dossierDisclosure: string;
      fragmentsByStage: {
        stage1Title: string;
        stage2Title: string;
        stage3Title: string;
        stage4Title: string;
        stage5Title: string;
      };
      narrativeCores: [string, string, string];
      operatorMarginNotes: [string, string, string];
      stageTemplates: {
        s1: string;
        s2: string;
        s3: string;
        s4: string;
      };
    };
    sr: {
      idle: string;
      sweeping: string;
      nearLock: string;
      locked: string;
      decoding: string;
      complete: string;
      localeSwitched: string;
    };
    haunted: {
      chapterProgressLabel: string;
      watchTimeAnomalyLabel: string;
      watchTimeValue: string;
      roomKicker: string;
      secondNeedleNote: string;
      wornScaleLabel: string;
      recorderAnomalyTitle: string;
      recorderAnomalyBody: string;
      phantomLegend: string;
      reflectionAria: string;
      reflectionToggleShow: string;
      reflectionToggleHide: string;
      reflectionGlimpseHint: string;
      playTransmissionBtn: string;
      stopTransmissionBtn: string;
      chapters: {
        ch1Badge: string;
        ch1Title: string;
        ch1Body: string;
        ch2Badge: string;
        ch2Title: string;
        ch2Body: string;
        ch3Badge: string;
        ch3Title: string;
        ch3Quote: string;
        ch3Note: string;
        ch4Badge: string;
        ch4Title: string;
        ch4Body: string;
        ch4OpenAnatomyBtn: string;
        ch5Badge: string;
        ch5Title: string;
        ch5Body: string;
        ch6Badge: string;
        ch6Title: string;
        ch6Body: string;
        ch6SuggestedPrefix: string;
      };
    };
  };
  micrositeUi: {
    rdf: {
      sectionLabel: string;
      nullAzimuthLabel: string;
      hartlandFixLabel: string;
      convergenceLabel: string;
      btnAutoNull: string;
      disclaimer: string;
    };
    slugPages: {
      backToArchive: string;
      accessionLabel: string;
      dateLabel: string;
      intensityLabel: string;
      inclinationLabel: string;
      declinationLabel: string;
      loggedByLabel: string;
      telemetryReadoutHeading: string;
      simulatedBadge: string;
      crossRefHeading: string;
      backToFieldNotes: string;
      operatorLogbookBadge: string;
      dateLoggedLabel: string;
      observerLabel: string;
      linkedArchiveHeading: string;
      openArchiveBtn: string;
    };
    telemetryChart: {
      heading: string;
      subtitle: string;
      series1979: string;
      series1989: string;
      series1992: string;
      openSourceRecord: string;
    };
    stationDiagram: {
      ariaLabel: string;
      title: string;
      antennaLabel: string;
      receiverLabel: string;
      variometerLabel: string;
      archiveVaultLabel: string;
      cableNote: string;
    };
    observatoryExtras: {
      rfSchematicTitle: string;
      instruments: [
        { title: string; model: string; desc: string },
        { title: string; model: string; desc: string },
        { title: string; model: string; desc: string },
      ];
    };
    researchExtras: {
      tracks: [
        { title: string; subtitle: string; body: string; stat: string },
        { title: string; subtitle: string; body: string; stat: string },
        { title: string; subtitle: string; body: string; stat: string },
      ];
      telemetryMetricsHeading: string;
    };
    archiveExtras: {
      catAnomaly: string;
      catBaseline: string;
      catSolar: string;
      catObservation: string;
      catMaintenance: string;
      classUnrestricted: string;
      classRestricted: string;
      classArchived: string;
      noMatchMessage: string;
    };
    fieldNotesExtras: {
      filterGroupAria: string;
      typeObservation: string;
      typeAnomaly: string;
      typeMaintenance: string;
      typeExpedition: string;
    };
  };
}
