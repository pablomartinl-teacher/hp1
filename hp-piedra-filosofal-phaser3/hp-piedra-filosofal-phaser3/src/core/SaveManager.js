const SAVE_KEY = 'hp_piedra_filosofal_phaser_v1';

const DEFAULT_STATE = {
  version: 1,
  chapter: 9,
  roomId: 'corridor_3f',
  spawnId: 'entry_left',
  housePoints: {
    gryffindor: 120,
    slytherin: 145,
    ravenclaw: 110,
    hufflepuff: 95
  },
  inventory: ['varita_acebo', 'nota_duelo', 'capa_invisible'],
  learnedSpells: ['alohomora', 'lumos', 'wingardium_leviosa', 'desilusionador'],
  companions: ['hermione', 'ron'],
  activeCompanion: 'hermione',
  flags: {
    door_3f_unlocked: false,
    portrait_warned: false,
    lamps_extinguished: 0,
    mcgonagall_transformed: false,
    fluffy_discovered: false
  },
  diaryEntries: [
    'Cap. 9: Malfoy nos retó a un duelo a medianoche en el salón de trofeos, pero era una trampa para que Filch nos atrapara.',
    'Hermione conoce el encantamiento Alohomora para abrir puertas cerradas.'
  ]
};

export class SaveManager {
  constructor() {
    this.state = this.load();
  }

  load() {
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) return structuredClone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(DEFAULT_STATE),
        ...parsed,
        housePoints: { ...DEFAULT_STATE.housePoints, ...(parsed.housePoints || {}) },
        flags: { ...DEFAULT_STATE.flags, ...(parsed.flags || {}) }
      };
    } catch {
      return structuredClone(DEFAULT_STATE);
    }
  }

  save() {
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(this.state));
    } catch {
      // Ignorar si almacenamiento privado está lleno
    }
  }

  reset() {
    this.state = structuredClone(DEFAULT_STATE);
    this.save();
    return this.state;
  }

  hasItem(itemId) {
    return this.state.inventory.includes(itemId);
  }

  addItem(itemId) {
    if (!this.hasItem(itemId)) {
      this.state.inventory.push(itemId);
      this.save();
      return true;
    }
    return false;
  }

  learnSpell(spellId) {
    if (!this.state.learnedSpells.includes(spellId)) {
      this.state.learnedSpells.push(spellId);
      this.save();
      return true;
    }
    return false;
  }

  setFlag(key, value) {
    this.state.flags[key] = value;
    this.save();
  }

  getFlag(key, fallback = false) {
    return key in this.state.flags ? this.state.flags[key] : fallback;
  }

  addDiary(entry) {
    if (!this.state.diaryEntries.includes(entry)) {
      this.state.diaryEntries.unshift(entry);
      this.save();
    }
  }

  addHousePoints(house, amount) {
    if (house in this.state.housePoints) {
      this.state.housePoints[house] = Math.max(0, this.state.housePoints[house] + amount);
      this.save();
    }
  }
}

export const saveManager = new SaveManager();
