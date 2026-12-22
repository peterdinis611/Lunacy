export type Dictionary = {
  meta: {
    homeTitle: string
    homeDescription: string
    socialAlt: string
    featureList: string[]
    loginTitle: string
    registerTitle: string
    workspaceTitle: string
    editorTitle: string
    editorLoading: string
    socialCardLine1: string
    socialCardLine2: string
    socialCardTags: string
    socialCardTools: string
    socialCardSample: string
  }
  hero: {
    signIn: string
    register: string
    openWorkspace: string
    titleLine1: string
    titleLine2: string
    support: string
    tryCanvas: string
    weight: string
    tracking: string
    caps: string
    color: string
    font: string
    on: string
    off: string
  }
  tour: {
    title: string
    steps: { id: string; title: string; note: string }[]
  }
  features: {
    title: string
    subtitle: string
    items: { title: string; body: string }[]
  }
  flow: {
    title: string
    subtitle: string
    items: { step: string; title: string; body: string }[]
  }
  show: {
    title: string
    frame: string
    layers: string
    json: string
    formatAria: string
    intro: string
    boardMeta: string
    colName: string
    colType: string
    colSize: string
    colFill: string
    layersTitle: string
    layersMeta: string
    visible: string
    selected: string
    layersSum: string
    jsonTitle: string
    jsonMeta: string
  }
  bands: { id: string; line: string; detail: string }[]
  toolsTitle: string
  fieldsTitle: string
  tools: [string, string, string][]
  fields: [string, string][]
  keysTitle: string
  mediaAlt: string
  mediaCaption: string
  videoCaption: string
  cta: {
    lead: string
    placeholder: string
    open: string
    note: string
    fileAria: string
  }
  footer: {
    statement: string
    legal: string
    createAccount: string
    createLegal: string
    thisBrowser: string
    openWorkspace: string
    navWorkspace: string
    navLogin: string
    navRegister: string
    navHow: string
    navShow: string
    navKeys: string
    credits: string
  }
  locale: {
    label: string
  }
  common: {
    home: string
    workspace: string
  }
  dashboard: {
    home: string
    workspaceLabel: string
    signOut: string
    signOutTitle: string
    newFile: string
    yourFiles: string
    yourFilesHint: string
    fileOne: string
    fileFew: string
    fileMany: string
    loading: string
    emptyTitle: string
    emptyHint: string
    emptyCanvas: string
    deleteFile: string
    restoreFile: string
    deleteForever: string
    starFile: string
    unstarFile: string
    searchPlaceholder: string
    recent: string
    starred: string
    trash: string
    folders: string
    allFiles: string
    newFolder: string
    folderName: string
    renameFolder: string
    deleteFolder: string
    moveToFolder: string
    noFolder: string
    emptySearch: string
    emptyStarred: string
    emptyTrash: string
    emptyFolder: string
    designName: string
    footer: string
    justNow: string
    minutesAgo: string
    hoursAgo: string
    daysAgo: string
  }
  auth: {
    navAria: string
    home: string
    workspace: string
    stageAria: string
    kickerRegister: string
    kickerLogin: string
    headlineRegister1: string
    headlineRegister2: string
    headlineLogin1: string
    headlineLogin2: string
    leadRegister: string
    leadLogin: string
    boardMeta: string
    boardSync: string
    boardAria: string
    statusRegister: string
    statusLogin: string
    modeAria: string
    loginTab: string
    registerTab: string
    sessionActive: string
    continueWorkspace: string
    signOut: string
    titleRegister: string
    titleLogin: string
    subRegister: string
    subLogin: string
    nameLabel: string
    nameHint: string
    namePlaceholder: string
    emailLabel: string
    emailPlaceholder: string
    passwordLabel: string
    passwordHint: string
    showPassword: string
    hidePassword: string
    strengthLabel: string
    strengthEmpty: string
    strengthWeak: string
    strengthBasic: string
    strengthGood: string
    strengthStrong: string
    confirmLabel: string
    submitRegister: string
    submitLogin: string
    pendingRegister: string
    pendingLogin: string
    specimenRegister: string
    specimenLogin: string
    errorGeneric: string
    errorPasswordsMismatch: string
    errorInvalidEmail: string
    errors: {
      USERNAME_TAKEN: string
      USERNAME_TOO_SHORT: string
      USERNAME_TOO_LONG: string
      USERNAME_HAS_SURROUNDING_WHITESPACE: string
      USERNAME_HAS_INVALID_CHARACTERS: string
      USER_NOT_FOUND: string
      INVALID_CREDENTIALS: string
      PASSWORD_TOO_SHORT: string
      PASSWORD_TOO_LONG: string
      PASSWORD_HAS_SURROUNDING_WHITESPACE: string
      PASSWORD_TOO_COMMON: string
      RATE_LIMITED: string
    }
  }
  share: {
    kicker: string
    title: string
    body: string
    backHome: string
    openWorkspace: string
    boardMeta: string
    status: string
  }
}
