/**
 * Guiones interactivos fieles al libro (Vertical Slice: Cap. 9 y Cap. 1).
 * Cada nodo puede disparar acciones del motor: abrir trazado de varita,
 * sumar puntos de casa, guardar entradas del diario o cambiar de sala.
 */
export const STORIES = {
  intro_corridor_3f: [
    {
      speaker: 'Hermione Granger',
      portrait: 'char_hermione',
      text: '¡Te lo dije! Malfoy nos engañó. Nunca pensó venir al salón de trofeos: avisó a Filch para que nos atrapara fuera de la cama.'
    },
    {
      speaker: 'Ron Weasley',
      portrait: 'char_ron',
      text: '¡Shhh! El farol de Filch viene por el pasillo. Si nos escondemos detrás de ese tapiz verde o lanzamos el encantamiento adecuado, no nos verá.'
    },
    {
      speaker: 'Harry Potter',
      portrait: 'char_harry',
      text: 'Hay una puerta cerrada al final del corredor. Si logramos pasar sin que Filch nos descubra, quizá podamos abrirla con un hechizo.'
    }
  ],

  portrait_warning: [
    {
      speaker: 'Retrato del Caballero',
      portrait: 'char_dumbledore',
      text: '¡Alto ahí, jovencitos de Gryffindor! Andar por el tercer piso a medianoche es una imprudencia... aunque el celador Filch está a punto de girar la esquina.',
      choices: [
        {
          label: '«¿Sabe qué hay tras la puerta del fondo?»',
          gotoNode: 'portrait_secret'
        },
        {
          label: '«Gracias, nos ocultaremos en el tapiz.»',
          actions: [{ type: 'diary', text: 'El retrato nos advirtió sobre el pasillo prohibido del tercer piso.' }]
        }
      ]
    }
  ],

  portrait_secret: [
    {
      speaker: 'Retrato del Caballero',
      portrait: 'char_dumbledore',
      text: 'Dumbledore prohibió ese pasillo por una razón muy peluda y con tres cabezas. Si vais a abrir esa cerradura con Alohomora, tened mucho cuidado.',
      actions: [
        { type: 'flag', key: 'portrait_warned', value: true },
        { type: 'diary', text: 'El retrato murmuró algo sobre un guardián de tres cabezas tras la puerta cerrada.' }
      ]
    }
  ],

  tapestry_hide: [
    {
      speaker: 'Ron Weasley',
      portrait: 'char_ron',
      text: '¡Buen sitio! Mientras estemos pegados al tapiz, el farol de Filch no nos detectará. También puedes usar la Varita para lanzar el Encantamiento Desilusionador.'
    }
  ],

  door_3f_locked: (save) => {
    if (save.getFlag('door_3f_unlocked')) {
      return [
        {
          speaker: 'Harry Potter',
          portrait: 'char_harry',
          text: 'La puerta ya cede... De dentro llega un gruñido grave y tres pares de ojos amarillos brillan sobre una trampilla.',
          choices: [
            {
              label: 'Viajar al escenario de prueba: Privet Drive (Cap. 1)',
              actions: [{ type: 'gotoRoom', roomId: 'privet_drive', spawnId: 'entry_left' }]
            },
            {
              label: 'Seguir explorando el pasillo',
              actions: []
            }
          ]
        }
      ];
    }
    return [
      {
        speaker: 'Ron Weasley',
        portrait: 'char_ron',
        text: '¡Estamos listos! Está cerrada con llave y oigo las pisadas de Filch cada vez más cerca.'
      },
      {
        speaker: 'Hermione Granger',
        portrait: 'char_hermione',
        text: '¡Oh, apártate! Dame tu varita, Harry. Traza el encantamiento «Alohomora» sobre la cerradura.',
        choices: [
          {
            label: '🪄 Trazar Alohomora ahora',
            actions: [{ type: 'castSpell', spellId: 'alohomora', targetId: 'door_3f' }]
          },
          {
            label: 'Esperar un momento',
            actions: []
          }
        ]
      }
    ];
  },

  door_3f_opened: [
    {
      speaker: 'Hermione Granger',
      portrait: 'char_hermione',
      text: '¡Clic! La cerradura ha cedido. Entrad rápido antes de que... ¡POR TODOS LOS CIELOS, MIRAD LO QUE HAY DEBAJO DE SUS PATAS!'
    },
    {
      speaker: 'Harry Potter',
      portrait: 'char_harry',
      text: 'Un perro gigante de tres cabezas... y está vigilando una trampilla en el suelo. ¡Vámonos de aquí antes de que se abalance!',
      actions: [
        { type: 'flag', key: 'door_3f_unlocked', value: true },
        { type: 'flag', key: 'fluffy_discovered', value: true },
        { type: 'points', house: 'gryffindor', amount: 15 },
        { type: 'diary', text: 'Abrimos la puerta con Alohomora: un perro monstruoso de tres cabezas custodia una trampilla.' }
      ]
    }
  ],

  filch_caught: [
    {
      speaker: 'Argus Filch',
      portrait: 'char_filch',
      text: '¡Aha! ¡Alumnos fuera de la cama a medianoche! La señora Norris y yo os llevamos directos al despacho de McGonagall... (Retrocedéis al inicio del corredor).'
    }
  ],

  // --- ESCENARIO 2: PRIVET DRIVE (Cap. 1) ---
  privet_cat_interact: [
    {
      speaker: 'Albus Dumbledore',
      portrait: 'char_dumbledore',
      text: 'Me alegro de verla aquí, profesora McGonagall. Nunca he visto a un gato sentarse tan tieso sobre un muro de ladrillo.'
    },
    {
      speaker: 'Profesora McGonagall',
      portrait: 'char_cat_mcgonagall',
      text: 'Usted también estaría tieso si llevara todo el día vigilando el número 4 de Privet Drive. ¿De verdad va a dejar aquí al pequeño Harry?',
      choices: [
        {
          label: '«Es el mejor lugar para él, lejos de la fama.»',
          actions: [
            { type: 'flag', key: 'mcgonagall_transformed', value: true },
            { type: 'diary', text: 'Cap. 1: Dumbledore y McGonagall conversan frente al número 4 de Privet Drive.' }
          ]
        },
        {
          label: 'Volver al Pasillo del Tercer Piso (Cap. 9)',
          actions: [{ type: 'gotoRoom', roomId: 'corridor_3f', spawnId: 'entry_left' }]
        }
      ]
    }
  ],

  privet_lamp_interact: [
    {
      speaker: 'Albus Dumbledore',
      portrait: 'char_dumbledore',
      text: 'Un toque del Apagador de plata... y la luz anaranjada de Privet Drive queda guardada a buen recaudo hasta que Hagrid aterrice.'
    }
  ]
};
