(function (global) {
  'use strict';

  const DICT = {
    pl: {
      toolbarAria: 'Sterowanie grą',
      newGameBtn: 'Nowa gra',
      newGameTitle: 'Zakończ aktualną grę i wróć do ekranu startowego',
      statsGroupsTitle: 'Liczba połączonych części',
      statsGroupsFmt: 'Grupy: {groups} / {total}',
      previewBtn: 'Podgląd',
      previewTitle: 'Pokaż lub ukryj podgląd oryginału',
      gridBtn: 'Siatka',
      gridTitle: 'Pokaż lub ukryj siatkę pocięcia puzzli na podglądzie',
      centerBtn: 'Wyśrodkuj',
      centerTitle: 'Wyśrodkuj widok na puzzlach',
      shuffleBtn: 'Przemieszaj',
      shuffleTitle: 'Przemieszaj luźne puzzle na widocznym obszarze',
      zoomTitle: 'Przybliżenie',
      zoomOutAria: 'Oddal',
      zoomInAria: 'Przybliż',
      zoomLockActiveTitle: 'Przybliżanie kółkiem aktywne — kliknij, aby zablokować i pokazać suwak',
      zoomLockLockedTitle: 'Przybliżanie kółkiem zablokowane — kliknij, aby odblokować',
      zoomSliderAria: 'Powiększenie ekranu',
      optionsTitle: 'Opcje',
      pieceCountLabel: 'Liczba puzzli:',
      pieceCountTitle: 'Liczba elementów',
      customOption: 'Własna...',
      customCountTitle: 'Wpisz liczbę puzzli (4–1500)',
      rotatePiecesLabel: 'Losowo obracaj puzzle',
      gridPreviewFmt: 'Podgląd siatki: {cols} × {rows} ({count} puzzli)',
      startGameBtn: 'Rozpocznij grę',
      chooseImageBtn: 'Wybierz obraz...',
      changeImageBtn: 'Zmień obraz...',
      sampleImageBtn: 'Użyj obrazu testowego',
      cancelSetupBtn: 'Wróć do gry',
      lmbTitle: 'Lewy przycisk myszy',
      lmbDesc: 'Przenoszenie puzzli i całych połączonych grup',
      rmbTitle: 'Prawy przycisk myszy',
      rmbDesc: 'Przesuwanie ekranu planszy',
      mmbTitle: 'Środkowy przycisk myszy (przytrzymanie)',
      mmbAria: 'Środkowy przycisk myszy',
      mmbStrong: 'Przytrzymanie i ruch:',
      mmbDesc: 'rozsuwanie puzzli na boki',
      wheelAria: 'Kółko myszy',
      wheelPieceStrong: 'Nad puzzlem:',
      wheelPieceDesc: 'obracanie elementu (CW / CCW)',
      snapIconTitle: 'Łączenie puzzli',
      snapStrong: 'Zbliżenie i puszczenie:',
      snapDesc: 'pasujące elementy łączą się na stałe',
      wheelBgStrong: 'Na tle:',
      wheelBgDesc: 'przybliżanie i oddalanie widoku',
      previewHeader: 'Podgląd obrazu',
      previewCloseAria: 'Zamknij podgląd',
      previewImgAlt: 'Podgląd układanego obrazu',
      resizeTitle: 'Przeciągnij, aby zmienić rozmiar',
      winBadge: 'Gratulacje!',
      winHeading: 'Układanka ukończona!',
      winDefaultDetails: 'Wszystkie elementy zostały połączone.',
      winAgainBtn: 'Zagraj ponownie',
      winViewBtn: 'Zobacz puzzle',
      confirmCancelBtn: 'Anuluj',
      confirmNewGameTitle: 'Zakończyć aktualną grę?',
      confirmNewGameMessage: 'Czy na pewno chcesz zakończyć aktualną grę?',
      confirmNewGameBtn: 'Tak, zakończ',
      confirmResetTitle: 'Przywrócić domyślne opcje?',
      confirmResetMessage: 'Czy na pewno chcesz przywrócić wszystkie opcje do wartości domyślnych?',
      confirmResetBtn: 'Tak, przywróć',
      optionsModalTitle: 'Opcje',
      optionsCloseAria: 'Zamknij opcje',
      optLanguageLabel: 'Język:',
      optLockLargeLabel: 'Nie obracaj dużych ułożonych elementów',
      optLargeMinLabel: 'Od ilu elementów blokować obrót:',
      optWheelZoomLabel: 'Przybliżanie i oddalanie ekranu kółkiem myszy',
      optFlipEnabledLabel: 'Przewracanie puzzli do góry nogami',
      optFlipEnabledTitle: 'Losuje część puzzli spodem do góry i pozwala im przewracać się przy podnoszeniu innych elementów',
      optPhysics3DLabel: 'Fizyka 3D, pochylanie i kolizje stosów',
      optPhysics3DTitle: 'Wyłączenie przełącza grę w lekki tryb 2D z góry (bez pochylania 3D i stosów, z zachowaniem rozsuwania)',
      optSnapOnRotateLabel: 'Przyciągaj automatycznie puzzle przy obracaniu jeśli pasują',
      optSnapOnRotateTitle: 'Automatycznie łączy pasujące puzzle podczas obracania ich kółkiem myszy',
      optRotationSpeedLabel: 'Czułość obracania puzzli:',
      optRotationSpeedTitle: 'Czułość obracania puzzli kółkiem myszy',
      optCooldownLabel: 'Pauza po złączeniu / obrocie:',
      optCooldownTitle: 'Opóźnienie blokujące przypadkowy obrót grupy po złączeniu lub zoom po zjechaniu z puzzla',
      optSnapModeLabel: 'Tolerancja łączenia puzzli:',
      optSnapModeTitle: 'Dopuszczalna różnica kąta i odległości przy łączeniu puzzli',
      snapStrict: 'Ścisła (5°)',
      snapStandard: 'Standardowa (15°)',
      snapEasy: 'Łatwa (25°)',
      optBoardThemeLabel: 'Tło planszy:',
      optBoardThemeAria: 'Tło planszy',
      themeNavy: 'Ciemny granat',
      themeSlate: 'Grafitowy szary',
      themeFelt: 'Zielone sukno',
      themeWoodLight: 'Jasne drewno',
      themeWoodDarkDefault: 'Ciemne drewno (domyślny)',
      themeLight: 'Jasny stół',
      optResetBtn: 'Przywróć domyślne',
      optDoneBtn: 'Gotowe',
      dropMessage: 'Upuść obraz, aby ułożyć z niego puzzle',
      hintLmbKey: 'LPM',
      hintLmbAction: 'przeciągnij puzzle',
      hintRmbKey: 'PPM',
      hintRmbAction: 'przesuwaj planszę',
      hintWheelKey: 'Kółko',
      hintWheelBoth: 'obróć puzzel / przybliż',
      hintWheelRotateOnly: 'obróć puzzel',
      hintWheelZoomOnly: 'przybliżenie',
      hintWheelDisabled: 'wyłączone'
    },
    en: {
      toolbarAria: 'Game controls',
      newGameBtn: 'New game',
      newGameTitle: 'End the current game and return to the start screen',
      statsGroupsTitle: 'Connected group count',
      statsGroupsFmt: 'Groups: {groups} / {total}',
      previewBtn: 'Preview',
      previewTitle: 'Show or hide the reference image preview',
      gridBtn: 'Grid',
      gridTitle: 'Show or hide the puzzle cut grid on the preview',
      centerBtn: 'Center',
      centerTitle: 'Center view on the puzzle pieces',
      shuffleBtn: 'Shuffle',
      shuffleTitle: 'Scatter loose pieces across the visible board',
      zoomTitle: 'Zoom',
      zoomOutAria: 'Zoom out',
      zoomInAria: 'Zoom in',
      zoomLockActiveTitle: 'Mouse wheel zoom active — click to lock and show slider',
      zoomLockLockedTitle: 'Mouse wheel zoom locked — click to unlock',
      zoomSliderAria: 'Screen zoom',
      optionsTitle: 'Options',
      pieceCountLabel: 'Pieces:',
      pieceCountTitle: 'Number of pieces',
      customOption: 'Custom...',
      customCountTitle: 'Enter piece count (4–1500)',
      rotatePiecesLabel: 'Rotate pieces randomly',
      gridPreviewFmt: 'Grid preview: {cols} × {rows} ({count} pieces)',
      startGameBtn: 'Start game',
      chooseImageBtn: 'Choose image...',
      changeImageBtn: 'Change image...',
      sampleImageBtn: 'Use sample image',
      cancelSetupBtn: 'Back to game',
      lmbTitle: 'Left mouse button',
      lmbDesc: 'Move pieces and connected groups',
      rmbTitle: 'Right mouse button',
      rmbDesc: 'Pan around the board',
      mmbTitle: 'Middle mouse button (hold)',
      mmbAria: 'Middle mouse button',
      mmbStrong: 'Hold and move:',
      mmbDesc: 'spread puzzle clusters apart',
      wheelAria: 'Mouse wheel',
      wheelPieceStrong: 'Over a piece:',
      wheelPieceDesc: 'rotate piece (CW / CCW)',
      snapIconTitle: 'Connecting pieces',
      snapStrong: 'Move close & release:',
      snapDesc: 'matching pieces lock together permanently',
      wheelBgStrong: 'Over background:',
      wheelBgDesc: 'zoom view in and out',
      previewHeader: 'Image preview',
      previewCloseAria: 'Close preview',
      previewImgAlt: 'Puzzle reference preview',
      resizeTitle: 'Drag to resize',
      winBadge: 'Congratulations!',
      winHeading: 'Puzzle completed!',
      winDefaultDetails: 'All pieces have been connected.',
      winAgainBtn: 'Play again',
      winViewBtn: 'View puzzle',
      confirmCancelBtn: 'Cancel',
      confirmNewGameTitle: 'End current game?',
      confirmNewGameMessage: 'Are you sure you want to end the current game?',
      confirmNewGameBtn: 'Yes, end game',
      confirmResetTitle: 'Reset default options?',
      confirmResetMessage: 'Are you sure you want to reset all options to default values?',
      confirmResetBtn: 'Yes, reset',
      optionsModalTitle: 'Options',
      optionsCloseAria: 'Close options',
      optLanguageLabel: 'Language:',
      optLockLargeLabel: 'Lock rotation of large upright groups',
      optLargeMinLabel: 'Minimum pieces to lock rotation:',
      optWheelZoomLabel: 'Zoom board with mouse wheel',
      optFlipEnabledLabel: 'Flipping pieces upside down',
      optFlipEnabledTitle: 'Deals some pieces face down and allows pieces to flip upside down when disturbed by lifting nearby pieces',
      optPhysics3DLabel: '3D physics, tilt & stack collisions',
      optPhysics3DTitle: 'Disable for a lightweight 2D top-down mode (no 3D tilt or stacks, keeps piece scattering)',
      optSnapOnRotateLabel: 'Automatically snap pieces when rotating if they match',
      optSnapOnRotateTitle: 'Automatically connect matching pieces while rotating them with the mouse wheel',
      optRotationSpeedLabel: 'Piece rotation sensitivity:',
      optRotationSpeedTitle: 'Mouse wheel piece rotation sensitivity',
      optCooldownLabel: 'Pause after snap / rotation:',
      optCooldownTitle: 'Delay preventing accidental group rotation after snap or zoom after leaving a piece',
      optSnapModeLabel: 'Piece snap tolerance:',
      optSnapModeTitle: 'Allowed angle and distance tolerance when snapping pieces',
      snapStrict: 'Strict (5°)',
      snapStandard: 'Standard (15°)',
      snapEasy: 'Easy (25°)',
      optBoardThemeLabel: 'Board background:',
      optBoardThemeAria: 'Board background',
      themeNavy: 'Dark navy',
      themeSlate: 'Slate gray',
      themeFelt: 'Green felt',
      themeWoodLight: 'Light wood',
      themeWoodDarkDefault: 'Dark wood (default)',
      themeLight: 'Light table',
      optResetBtn: 'Reset defaults',
      optDoneBtn: 'Done',
      dropMessage: 'Drop an image to start a puzzle',
      hintLmbKey: 'LMB',
      hintLmbAction: 'drag pieces',
      hintRmbKey: 'RMB',
      hintRmbAction: 'pan board',
      hintWheelKey: 'Wheel',
      hintWheelBoth: 'rotate piece / zoom',
      hintWheelRotateOnly: 'rotate piece',
      hintWheelZoomOnly: 'zoom',
      hintWheelDisabled: 'disabled'
    }
  };

  function detectSystemLanguage() {
    try {
      const langs = Array.isArray(navigator.languages) && navigator.languages.length
        ? navigator.languages
        : [navigator.language || navigator.userLanguage || ''];
      const primary = String(langs[0] || '');
      return /^pl\b/i.test(primary) ? 'pl' : 'en';
    } catch (_) {
      return 'en';
    }
  }

  function normalizeLanguage(lang) {
    return lang === 'pl' || lang === 'en' ? lang : detectSystemLanguage();
  }

  function t(lang, key, vars) {
    const dict = DICT[lang] || DICT.en;
    let str = dict[key] !== undefined ? dict[key] : (DICT.en[key] || key);
    if (vars) {
      const keys = Object.keys(vars);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        str = str.split(`{${k}}`).join(String(vars[k]));
      }
    }
    return str;
  }

  function applyDom(lang) {
    document.documentElement.lang = lang;

    const textEls = document.querySelectorAll('[data-i18n]');
    for (let i = 0; i < textEls.length; i++) {
      const el = textEls[i];
      el.textContent = t(lang, el.dataset.i18n);
    }

    const titleEls = document.querySelectorAll('[data-i18n-title]');
    for (let i = 0; i < titleEls.length; i++) {
      const el = titleEls[i];
      el.title = t(lang, el.dataset.i18nTitle);
    }

    const ariaEls = document.querySelectorAll('[data-i18n-aria]');
    for (let i = 0; i < ariaEls.length; i++) {
      const el = ariaEls[i];
      el.setAttribute('aria-label', t(lang, el.dataset.i18nAria));
    }

    const altEls = document.querySelectorAll('[data-i18n-alt]');
    for (let i = 0; i < altEls.length; i++) {
      const el = altEls[i];
      el.alt = t(lang, el.dataset.i18nAlt);
    }
  }

  global.PuzzleI18n = {
    detectSystemLanguage,
    normalizeLanguage,
    t,
    applyDom
  };
})(window);
