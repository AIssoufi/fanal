# Écarts entre les maquettes et le code

Tout choix de design fait en codant, absent des maquettes ou contraire à elles, est noté ici au moment où il est fait, avec le ticket qui l'a fait. Le design vide ce tableau en tranchant chaque ligne : il corrige la maquette, ou demande de changer le code.

Références : les maquettes (`*.dc.html`), `docs/design-system/tokens.json` et les « Règles de conception » de `docs/design-system/README.md`. En cas de doute, les règles priment sur une maquette plus ancienne.

| Date | Écran | Maquette | Codé | Raison |
| --- | --- | --- | --- | --- |
| 6 décembre 2026 | Éditeur, fil d’Ariane d’une publication enregistrée (Main) | « Publications / Nouvelle publication » | Le fil d’Ariane finit par le titre : « Publications / Modifier le brouillon », « Publications / Publication » | T27b. Les décisions du 6 décembre changent le titre, pas le fil d’Ariane ; « Nouvelle publication » serait faux au-dessus d’un brouillon. |
| 6 décembre 2026 | Éditeur, copie d’une publication publiée depuis la semaine du calendrier (CalendarWeek) | Aucun titre dessiné pour la copie | « Modifier le brouillon » : la copie est un brouillon enregistré, qui s’ouvre à sa propre adresse | T27b. La règle « Titre d’un brouillon repris » s’applique à tout brouillon enregistré. |
| 6 décembre 2026 | Titre de l’onglet d’une publication enregistrée | Aucun titre d’onglet dessiné | « Fanal, nouvelle publication », comme avant, pour un brouillon comme pour une publication en lecture seule | T27b, à trancher. Les décisions changent le titre de la page ; l’onglet pourrait suivre (« Fanal, modifier le brouillon », « Fanal, publication »). |
| 6 décembre 2026 | Éditeur, phrase sous « Soumettre pour validation » (Main, MobileCompose) | Aucune phrase dessinée | « Un administrateur relira cette publication avant son envoi. » sous les boutons de l’en-tête, alignée à droite, en `caption` `ink-muted` ; sur téléphone, sous le bouton de la barre du bas, centrée ; elle décrit le bouton (`aria-describedby`). Pas dans l’aperçu plein écran | T27b. Les décisions disent « sous le bouton » sans le dessiner ; le style est celui des indications. |
| 6 décembre 2026 | Validation, publication validée sans nom de l’auteur (Review) | « Un e-mail prévient Hugo. » | « Un e-mail prévient l’auteur. » quand le compte de l’auteur n’a plus de nom | T27b. Variante de la décision 1.9, comme « L’auteur reçoit votre commentaire. » |
| 6 décembre 2026 | Toast de bienvenue sans rôle connu (Invitation) | « Vous avez rejoint l’espace avec le rôle rédacteur. » | « Vous avez rejoint l’espace. » (« … l’équipe. » sans nom d’espace) | T27b. Variante de la décision 2.1.2, pour une session dont le rôle est inconnu. |
| 6 décembre 2026 | Paramètres d’un compte, 12 créneaux (AccountSettings) | Aucun état dessiné | « 12 créneaux au plus. » en `caption` `ink-muted`, à la place du champ ; il prend le focus quand le douzième créneau vient d’être ajouté | T27b. Le bouton qui avait le focus disparaît : sans cela, le focus tomberait sur la page. |

Dernier tri : 6 décembre 2026, 7 lignes du T27a, décisions dans `decisions-6-decembre.md` (partie 6).
