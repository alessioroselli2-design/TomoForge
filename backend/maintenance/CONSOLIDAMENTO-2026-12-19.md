# Consolidamento TomoForge — 19 dicembre 2026

Base verificata: main, merge #715. Questa revisione non modifica Supabase,
schema, asset grafici, provider IA o carte salvate.

## Classi 2014

I record PHB italiani verificati di Druido, Guerriero, Ladro, Mago, Monaco,
Paladino, Stregone e Warlock avevano `competenze` e alias vuoti. Le regole
2014 sono state confrontate con i riepiloghi originali presenti nella
biblioteca e le [Basic Rules 2014](https://www.dndbeyond.com/sources/dnd/basic-rules-2014/classes).
Il fallback vale solo per questi record verificati con fonte PHB 2014
esplicita, senza fonti di edizione incompatibile e senza competenze già
compilate. Vale anche per l'ereditarietà delle sottoclassi. Il testo completo
rimane disponibile; la carta usa lo stesso blueprint per DOM/PNG/PDF.

Per la sistemazione persistente, dopo il collaudo e autorizzazione esplicita:
generare il SELECT con `python backend/maintenance/plan_class_proficiency_backfill.py --owner ID`.
Verificare che siano gli otto record attesi dell'utente corretto. Il comando
con `--apply` stampa un UPDATE limitato al medesimo proprietario e ai campi
ancora vuoti, con protezione contro modifiche concorrenti e ROLLBACK predefinito.
Non esegue SQL. Prima verificare il risultato; effettuare COMMIT solo con
autorizzazione. Ricontrollare il conteggio e i campi dopo l'eventuale applicazione.

## Manuali / salvataggio

Timeout di 30 secondi per caricamento fonti, anteprima e applicazione.
Timeout di un POST, errore di rete o esito server incerto: nessun retry
automatico, richiesta esplicita di ricaricare la scheda prima di riprovare.

## Incantesimi

50 record spagnoli con flag storici hanno già il marcatore
`source_copy_only_20261028.not_a_playable_card`, ciascuno con collegamento
diretto a una fonte italiana canonica verificata, dello stesso utente e tipo.
Nessuno dei 50 era collegato a una carta salvata. I flag sono intenzionalmente
conservati; 27 segnalano possibile continuazione, 23 altre anomalie della
fonte. Non sono nuovi errori dimostrati del testo canonico. Il codice ora
riconosce lo stato `source_only` e impedisce l'applicazione di questi record;
il selettore del Grimorio non li propone come duplicati. Nessun record eliminato.

## Categorie generiche

1.336 record `other` non verificati, di cui 1.245 needs_review e 91 pending.
Censimento basato su flag esistenti: 887 hanno un'indicazione di isolamento,
frammento, duplicato o riclassificazione; 449 non hanno tale indicazione
esplicita (19 coincidono per nome con una voce principale verificata,
430 no). Un nome coincidente non dimostra equivalenza. Sono presenti
sezioni narrative, tabelle, OCR spezzati e riletture di carte già coperte.
I 16 estratti con intestazioni da incantesimo hanno corrispondenze o
indicazioni di estratto parziale: non promuovere automaticamente.
11 record generici nativi pending senza flag venivano considerati usabili;
ora richiedono revisione esplicita. Non promuovere, cancellare o dichiarare
verificati i 449 residui senza confronto con la fonte. Priorità residua per
origine: Eberron 121, Bigby 68, Xanathar 62, PHB italiano 39, DMG 32,
MPMM 81, PHB spagnolo 24, altre fonti 22. Il censimento non equivale a
una verifica pagina per pagina.

## Pull request storiche

- #712: rifinitura personaggi V3 superata dalla V5 approvata (#715).
- #690: prototipo di quattro incantesimi, non la versione finale.
- #688, #687, #685, #684, #683: iterazioni del master classi precedenti agli
  emblemi HD e alle cornici approvate; non ripristinare.
- #703: vecchio perimetro sintetico 2%; main usa esplicitamente canvas 5:7
  completo, senza bordo sintetico, con test duplex. Non fare merge.
- #629: censimento di veicoli, cavalcature, merci e servizi, fuori dallo
  scope iniziale; richiede decisione specifica.
- #594: vecchia integrazione develop/main (786 file); non fare merge senza
  revisione puntuale.

Conservare la cronologia e i rami; nessuna integrazione automatica delle vecchie PR.
