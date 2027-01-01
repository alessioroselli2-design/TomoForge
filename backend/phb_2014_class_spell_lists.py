"""Reviewed positive class membership only, from the owner's Italian PHB
printed and physical pp. 207–211. No spell prose or manufactured library rows.
Names and levels are used only when an independently trusted spell record exists.
"""

def _tiers(*rows):
    return {i: tuple(row.split("|")) for i, row in enumerate(rows) if row}


PHB_CLASS_SPELL_LISTS = {
    "bard": _tiers(
        "Amicizia|Beffa Crudele|Colpo Accurato|Illusione Minore|Interdizione alle Lame|Luce|Luci Danzanti|Mano Magica|Messaggio|Prestidigitazione|Riparare",
        "Amicizia con gli Animali|Anatema|Caduta Morbida|Camuffare Se Stesso|Charme su Persone|Comprensione dei Linguaggi|Cura Ferite|Eroismo|Identificare|Immagine Silenziosa|Individuazione del Magico|Luminescenza|Onda Tonante|Parlare con gli Animali|Parola Guaritrice|Passo Veloce|Risata Incontenibile di Tasha|Scritto Illusorio|Servitore Inosservato|Sonno|Sussurri Dissonanti",
        "Allucinazione di Forza|Animale Messaggero|Blocca Persone|Bocca Magica|Calmare Emozioni|Caratteristica Potenziata|Cecità/Sordità|Corona di Follia|Estasiare|Frantumare|Individuazione dei Pensieri|Invisibilità|Localizza Animali o Vegetali|Localizza Oggetto|Nube di Pugnali|Riscaldare il Metallo|Ristorare Inferiore|Scassinare|Silenzio|Suggestione|Vedere Invisibilità|Zona di Verità",
        "Anti-Individuazione|Capanna di Leomund|Chiaroveggenza|Crescita Vegetale|Dissolvi Magie|Glifo di Interdizione|Immagine Maggiore|Inviare|Linguaggi|Morte Apparente|Nube Maleodorante|Parlare con i Morti|Parlare con i Vegetali|Paura|Scagliare Maledizione|Trama Ipnotica",
        "Compulsione|Confusione|Invisibilità Superiore|Libertà di Movimento|Localizza Creatura|Metamorfosi|Porta Dimensionale|Terreno Illusorio",
        "Animare Oggetti|Blocca Mostri|Cerchio di Teletrasporto|Conoscenza delle Leggende|Costrizione|Cura Ferite di Massa|Dominare Persone|Fuorviare|Legame Planare|Modificare Memoria|Rianimare Morti|Ristorare Superiore|Risveglio|Scrutare|Sembrare|Sogno",
        "Danza Irresistibile di Otto|Illusione Programmata|Scopri il Percorso|Sguardo Penetrante|Suggestione di Massa|Vigilanza e Interdizione|Visione del Vero",
        "Forma Eterea|Gabbia di Forza|Immagine Proiettata|Miraggio Arcano|Reggia Meravigliosa di Mordenkainen|Resurrezione|Rigenerazione|Simbolo|Spada di Mordenkainen|Teletrasporto",
        "Dominare Mostri|Loquacità|Parola del Potere Stordire|Regressione Mentale|Vuoto Mentale",
        "Metamorfosi Pura|Parola del Potere Guarire|Parola del Potere Uccidere|Previsione",
    ),
    "cleric": _tiers(
        "Fiamma Sacra|Guida|Luce|Resistenza|Riparare|Salvare i Morenti|Taumaturgia",
        "Anatema|Benedizione|Comando|Creare o Distruggere Acqua|Cura Ferite|Dardo Tracciante|Individuazione del Bene e del Male|Individuazione del Magico|Individuazione delle Malattie e dei Veleni|Infliggi Ferite|Parola Guaritrice|Protezione dal Bene e dal Male|Purificare Cibo e Bevande|Santuario|Scudo della Fede",
        "Aiuto|Arma Spirituale|Blocca Persone|Calmare Emozioni|Caratteristica Potenziata|Cecità/Sordità|Fiamma Perenne|Localizza Oggetto|Preghiera di Guarigione|Presagio|Protezione dai Veleni|Riposo Inviolato|Ristorare Inferiore|Scopri Trappole|Silenzio|Vincolo di Interdizione|Zona di Verità",
        "Animare Morti|Camminare sull'Acqua|Cerchio Magico|Chiaroveggenza|Creare Cibo e Acqua|Dissolvi Magie|Faro di Speranza|Fondersi nella Pietra|Glifo di Interdizione|Guardiani Spirituali|Inviare|Linguaggi|Luce Diurna|Morte Apparente|Parlare con i Morti|Parola Guaritrice di Massa|Protezione dall'Energia|Rimuovi Maledizione|Rinascita|Scagliare Maledizione",
        "Controllare Acqua|Divinazione|Esilio|Guardiano della Fede|Interdizione alla Morte|Libertà di Movimento|Localizza Creatura|Scolpire Pietra",
        "Colpo Infuocato|Comunione|Conoscenza delle Leggende|Contagio|Costrizione|Cura Ferite di Massa|Dissolvi il Bene e il Male|Legame Planare|Piaga degli Insetti|Rianimare Morti|Ristorare Superiore|Santificare|Scrutare",
        "Alleato Planare|Banchetto degli Eroi|Barriera di Lame|Creare Non Morti|Ferire|Guarigione|Parola del Ritiro|Proibizione|Scopri il Percorso|Visione del Vero",
        "Evoca Celestiale|Forma Eterea|Parola Divina|Resurrezione|Rigenerazione|Simbolo|Spostamento Planare|Tempesta di Fuoco",
        "Aura Sacra|Campo Anti-Magia|Controllare Tempo Atmosferico|Terremoto",
        "Guarigione di Massa|Portale|Proiezione Astrale|Resurrezione Pura",
    ),
    "druid": _tiers(
        "Artificio Druidico|Frusta di Spine|Guida|Produrre Fiamma|Randello Incantato|Resistenza|Riparare|Spruzzo Velenoso",
        "Amicizia con gli Animali|Bacche Benefiche|Charme su Persone|Creare o Distruggere Acqua|Cura Ferite|Individuazione del Magico|Individuazione delle Malattie e dei Veleni|Intralciare|Luminescenza|Nube di Nebbia|Onda Tonante|Parlare con gli Animali|Parola Guaritrice|Passo Veloce|Purificare Cibo e Bevande|Saltare",
        "Animale Messaggero|Bagliore Lunare|Blocca Persone|Caratteristica Potenziata|Crescita di Spine|Folata di Vento|Lama Infuocata|Localizza Animali o Vegetali|Localizza Oggetto|Passare Senza Tracce|Pelle Coriacea|Percezione delle Bestie|Protezione dai Veleni|Riscaldare il Metallo|Ristorare Inferiore|Scopri Trappole|Scurovisione|Sfera Infuocata",
        "Camminare sull'Acqua|Crescita Vegetale|Dissolvi Magie|Evoca Animali|Fondersi nella Pietra|Invocare il Fulmine|Luce Diurna|Morte Apparente|Muro di Vento|Parlare con i Vegetali|Protezione dall'Energia|Respirare sott'Acqua|Tempesta di Nevischio",
        "Confusione|Controllare Acqua|Dominare Bestie|Evoca Creature Boschive|Evoca Elementali Minori|Inaridire|Insetto Gigante|Libertà di Movimento|Localizza Creatura|Metamorfosi|Muro di Fuoco|Pelle di Pietra|Rampicante Afferrante|Scolpire Pietra|Tempesta di Ghiaccio|Terreno Illusorio",
        "Comunione con la Natura|Contagio|Costrizione|Cura Ferite di Massa|Evoca Elementale|Guscio Anti-Vita|Legame Planare|Muro di Pietra|Piaga degli Insetti|Reincarnazione|Ristorare Superiore|Risveglio|Scrutare|Traslazione Arborea",
        "Bagliore Solare|Banchetto degli Eroi|Camminare nel Vento|Evoca Folletto|Guarigione|Muovere il Terreno|Muro di Spine|Scopri il Percorso|Trasporto Vegetale",
        "Inversione della Gravità|Miraggio Arcano|Rigenerazione|Spostamento Planare|Tempesta di Fuoco",
        "Antipatia/Simpatia|Controllare Tempo Atmosferico|Esplosione Solare|Forme Animali|Regressione Mentale|Terremoto|Tsunami",
        "Previsione|Resurrezione Pura|Tempesta di Vendetta|Trasformazione",
    ),
}

PHB_CLASS_SPELL_LISTS.update({
    "wizard": _tiers(
        "Amicizia|Colpo Accurato|Dardo di Fuoco|Fiotto Acido|Illusione Minore|Interdizione alle Lame|Luce|Luci Danzanti|Mano Magica|Messaggio|Prestidigitazione|Raggio di Gelo|Riparare|Spruzzo Velenoso|Stretta Folgorante|Tocco Gelido",
        "Allarme|Armatura Magica|Caduta Morbida|Camuffare Se Stesso|Charme su Persone|Comprensione dei Linguaggi|Dardo Incantato|Dardo Stregato|Disco Fluttuante di Tenser|Globo Cromatico|Identificare|Immagine Silenziosa|Individuazione del Magico|Mani Brucianti|Nube di Nebbia|Onda Tonante|Passo Veloce|Protezione dal Bene e dal Male|Raggio di Infermità|Risata Incontenibile di Tasha|Ritirata Rapida|Saltare|Scritto Illusorio|Scudo|Servitore Inosservato|Sonno|Spruzzo Colorato|Trova Famiglio|Unto|Vita Falsata",
        "Allucinazione di Forza|Alterare Se Stesso|Arma Magica|Aura Magica di Nystul|Blocca Persone|Bocca Magica|Cecità/Sordità|Corona di Follia|Fiamma Perenne|Folata di Vento|Frantumare|Freccia Acida di Melf|Immagine Speculare|Individuazione dei Pensieri|Ingrandire/Ridurre|Invisibilità|Levitazione|Localizza Oggetto|Movimenti del Ragno|Nube di Pugnali|Oscurità|Passo Velato|Raggio di Affaticamento|Raggio Rovente|Ragnatela|Riposo Inviolato|Scassinare|Scurovisione|Serratura Arcana|Sfera Infuocata|Sfocatura|Suggestione|Trucco della Corda|Vedere Invisibilità",
        "Animare Morti|Anti-Individuazione|Capanna di Leomund|Cerchio Magico|Chiaroveggenza|Controincantesimo|Destriero Fantomatico|Dissolvi Magie|Forma Gassosa|Fulmine|Glifo di Interdizione|Immagine Maggiore|Intermittenza|Inviare|Lentezza|Linguaggi|Morte Apparente|Nube Maleodorante|Palla di Fuoco|Paura|Protezione dall'Energia|Respirare sott'Acqua|Rimuovi Maledizione|Scagliare Maledizione|Tempesta di Nevischio|Tocco del Vampiro|Trama Ipnotica|Velocità|Volare",
        "Allucinazione Mortale|Confusione|Controllare Acqua|Esilio|Evoca Elementali Minori|Fabbricare|Inaridire|Invisibilità Superiore|Localizza Creatura|Metamorfosi|Muro di Fuoco|Occhio Arcano|Pelle di Pietra|Porta Dimensionale|Santuario Privato di Mordenkainen|Scolpire Pietra|Scrigno Segreto di Leomund|Scudo di Fuoco|Segugio Fedele di Mordenkainen|Sfera Elastica di Otiluke|Tempesta di Ghiaccio|Tentacoli Neri di Evard|Terreno Illusorio",
        "Animare Oggetti|Blocca Mostri|Cerchio di Teletrasporto|Cono di Freddo|Conoscenza delle Leggende|Contattare Altri Piani|Costrizione|Creazione|Dominare Persone|Evoca Elementale|Fuorviare|Legame Planare|Legame Telepatico di Rary|Mano di Bigby|Modificare Memoria|Muro di Forza|Muro di Pietra|Nube Mortale|Passapareti|Scrutare|Sembrare|Sogno|Telecinesi",
        "Bagliore Solare|Carne in Pietra|Catena di Fulmini|Cerchio di Morte|Contingenza|Creare Non Morti|Danza Irresistibile di Otto|Disintegrazione|Evocazioni Istantanee di Drawmij|Giara Magica|Globo di Invulnerabilità|Illusione Programmata|Muovere il Terreno|Muro di Ghiaccio|Portale Arcano|Sfera Congelante di Otiluke|Sguardo Penetrante|Suggestione di Massa|Vigilanza e Interdizione|Visione del Vero",
        "Celare|Dito della Morte|Forma Eterea|Gabbia di Forza|Immagine Proiettata|Inversione della Gravità|Miraggio Arcano|Palla di Fuoco Ritardata|Reggia Meravigliosa di Mordenkainen|Simbolo|Simulacro|Spada di Mordenkainen|Spostamento Planare|Spruzzo Prismatico|Teletrasporto",
        "Antipatia/Simpatia|Campo Anti-Magia|Clone|Controllare Tempo Atmosferico|Dominare Mostri|Esplosione Solare|Labirinto|Nube Incendiaria|Parola del Potere Stordire|Regressione Mentale|Semipiano|Telepatia|Vuoto Mentale",
        "Desiderio|Fatale|Fermare il Tempo|Imprigionare|Metamorfosi Pura|Muro Prismatico|Parola del Potere Uccidere|Portale|Previsione|Proiezione Astrale|Sciame di Meteore|Trasformazione",
    ),
    "paladin": _tiers(
        "",
        "Benedizione|Comando|Cura Ferite|Duello Obbligato|Eroismo|Favore Divino|Individuazione del Bene e del Male|Individuazione del Magico|Individuazione delle Malattie e dei Veleni|Protezione dal Bene e dal Male|Punizione Collerica|Punizione Incandescente|Punizione Tonante|Purificare Cibo e Bevande|Scudo della Fede",
        "Aiuto|Arma Magica|Localizza Oggetto|Protezione dai Veleni|Punizione Marchiante|Ristorare Inferiore|Trova Cavalcatura|Zona di Verità",
        "Arma Elementale|Aura di Vitalità|Cerchio Magico|Creare Cibo e Acqua|Dissolvi Magie|Luce Diurna|Manto del Crociato|Punizione Accecante|Rimuovi Maledizione|Rinascita",
        "Aura di Purezza|Aura di Vita|Esilio|Interdizione alla Morte|Localizza Creatura|Punizione Demoralizzante",
        "Cerchio di Potere|Costrizione|Dissolvi il Bene e il Male|Onda Distruttiva|Punizione Esiliante|Rianimare Morti",
    ),
    "ranger": _tiers(
        "",
        "Allarme|Amicizia con gli Animali|Bacche Benefiche|Colpo Intrappolante|Cura Ferite|Individuazione del Magico|Individuazione delle Malattie e dei Veleni|Marchio del Cacciatore|Nube di Nebbia|Parlare con gli Animali|Passo Veloce|Raffica di Spine|Saltare",
        "Animale Messaggero|Cordone di Frecce|Crescita di Spine|Localizza Animali o Vegetali|Localizza Oggetto|Passare Senza Tracce|Pelle Coriacea|Percezione delle Bestie|Protezione dai Veleni|Ristorare Inferiore|Scopri Trappole|Scurovisione|Silenzio",
        "Anti-Individuazione|Camminare sull'Acqua|Crescita Vegetale|Evoca Animali|Evoca Raffica|Freccia Folgorante|Luce Diurna|Muro di Vento|Parlare con i Vegetali|Protezione dall'Energia|Respirare sott'Acqua",
        "Evoca Creature Boschive|Libertà di Movimento|Localizza Creatura|Pelle di Pietra|Rampicante Afferrante",
        "Comunione con la Natura|Evoca Pioggia di Armi|Faretra Rapida|Traslazione Arborea",
    ),
    "sorcerer": _tiers(
        "Amicizia|Colpo Accurato|Dardo di Fuoco|Fiotto Acido|Illusione Minore|Interdizione alle Lame|Luce|Luci Danzanti|Mano Magica|Messaggio|Prestidigitazione|Raggio di Gelo|Riparare|Spruzzo Velenoso|Stretta Folgorante|Tocco Gelido",
        "Armatura Magica|Caduta Morbida|Camuffare Se Stesso|Charme su Persone|Comprensione dei Linguaggi|Dardo Incantato|Dardo Stregato|Globo Cromatico|Immagine Silenziosa|Individuazione del Magico|Mani Brucianti|Nube di Nebbia|Onda Tonante|Raggio di Infermità|Ritirata Rapida|Saltare|Scudo|Sonno|Spruzzo Colorato|Vita Falsata",
        "Allucinazione di Forza|Alterare Se Stesso|Blocca Persone|Caratteristica Potenziata|Cecità/Sordità|Corona di Follia|Folata di Vento|Frantumare|Immagine Speculare|Individuazione dei Pensieri|Ingrandire/Ridurre|Invisibilità|Levitazione|Movimenti del Ragno|Nube di Pugnali|Oscurità|Passo Velato|Raggio Rovente|Ragnatela|Scassinare|Scurovisione|Sfocatura|Suggestione|Vedere Invisibilità",
        "Camminare sull'Acqua|Chiaroveggenza|Controincantesimo|Dissolvi Magie|Forma Gassosa|Fulmine|Immagine Maggiore|Intermittenza|Lentezza|Linguaggi|Luce Diurna|Nube Maleodorante|Palla di Fuoco|Paura|Protezione dall'Energia|Respirare sott'Acqua|Tempesta di Nevischio|Trama Ipnotica|Velocità|Volare",
        "Confusione|Dominare Bestie|Esilio|Inaridire|Invisibilità Superiore|Metamorfosi|Muro di Fuoco|Pelle di Pietra|Porta Dimensionale|Tempesta di Ghiaccio",
        "Animare Oggetti|Blocca Mostri|Cerchio di Teletrasporto|Cono di Freddo|Creazione|Dominare Persone|Muro di Pietra|Nube Mortale|Piaga degli Insetti|Sembrare|Telecinesi",
        "Bagliore Solare|Catena di Fulmini|Cerchio di Morte|Disintegrazione|Globo di Invulnerabilità|Muovere il Terreno|Portale Arcano|Sguardo Penetrante|Suggestione di Massa|Visione del Vero",
        "Dito della Morte|Forma Eterea|Inversione della Gravità|Palla di Fuoco Ritardata|Spostamento Planare|Spruzzo Prismatico|Teletrasporto|Tempesta di Fuoco",
        "Dominare Mostri|Esplosione Solare|Nube Incendiaria|Parola del Potere Stordire|Terremoto",
        "Desiderio|Fermare il Tempo|Parola del Potere Uccidere|Portale|Sciame di Meteore",
    ),
    "warlock": _tiers(
        "Amicizia|Colpo Accurato|Deflagrazione Occulta|Illusione Minore|Interdizione alle Lame|Mano Magica|Prestidigitazione|Spruzzo Velenoso|Tocco Gelido",
        "Armatura di Agathys|Braccia di Hadar|Charme su Persone|Comprensione dei Linguaggi|Dardo Stregato|Intimorire Infernale|Protezione dal Bene e dal Male|Ritirata Rapida|Scritto Illusorio|Servitore Inosservato|Sortilegio",
        "Blocca Persone|Corona di Follia|Estasiare|Frantumare|Immagine Speculare|Invisibilità|Movimenti del Ragno|Nube di Pugnali|Oscurità|Passo Velato|Raggio di Affaticamento|Suggestione",
        "Cerchio Magico|Controincantesimo|Dissolvi Magie|Fame di Hadar|Forma Gassosa|Immagine Maggiore|Linguaggi|Paura|Rimuovi Maledizione|Tocco del Vampiro|Trama Ipnotica|Volare",
        "Esilio|Inaridire|Porta Dimensionale|Terreno Illusorio",
        "Blocca Mostri|Contattare Altri Piani|Scrutare|Sogno",
        "Carne in Pietra|Cerchio di Morte|Creare Non Morti|Evoca Folletto|Portale Arcano|Sguardo Penetrante|Suggestione di Massa|Visione del Vero",
        "Dito della Morte|Forma Eterea|Gabbia di Forza|Spostamento Planare",
        "Dominare Mostri|Loquacità|Parola del Potere Stordire|Regressione Mentale|Semipiano",
        "Imprigionare|Metamorfosi Pura|Parola del Potere Uccidere|Previsione|Proiezione Astrale",
    ),
})

PHB_CLASS_LIST_PAGES = {
    "bard": (207, 207), "cleric": (207, 208), "druid": (208, 208),
    "wizard": (208, 209), "paladin": (209, 210), "ranger": (210, 210),
    "sorcerer": (210, 211), "warlock": (211, 211),
}
