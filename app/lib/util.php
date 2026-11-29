<?php
// Listes de référence (identiques à celles de l'interface)
const INTENTIONS = ['durable' => 'Relation', 'serieux' => 'Des rencontres sérieuses', 'amitie' => "L'amitié d'abord"];
const COUPLE = ['Exclusif', 'Ouvert', 'À discuter'];
const POSITIONS = ['Actif', 'Passif', 'Versatile'];
const VISIBILITY = ['Out', 'Out auprès des proches', 'Discret'];
const ZODIAC = ['Bélier', 'Taureau', 'Gémeaux', 'Cancer', 'Lion', 'Vierge', 'Balance', 'Scorpion', 'Sagittaire', 'Capricorne', 'Verseau', 'Poissons'];
const LANGUAGES = ['Français', 'Anglais', 'Espagnol', 'Italien', 'Allemand', 'Portugais', 'Arabe', 'Langue des signes'];
const INTERESTS = ['Cuisine', 'Voyages', 'Cinéma', 'Lecture', 'Musique', 'Sport', 'Randonnée', 'Art', 'Vin', 'Théâtre', 'Photo', 'Jardinage', 'Danse', 'Jeux de société', 'Course à pied'];
const PROMPTS = ['Ce que je cherche', 'On s’entendra si', 'Je suis fier de', 'Mon plus beau voyage'];
const REPORT_REASONS = ['Faux profil', 'Photos inappropriées', 'Propos déplacés ou harcèlement', 'Arnaque ou demande d’argent', 'Semble mineur', 'Autre'];
const DRINK_SLOTS = ['Ce soir', 'Demain midi', 'Samedi après-midi', 'Dimanche matin'];
const WINK_LIMIT = 10;
const PLACES = ['Lyon 1er', 'Lyon 2e', 'Lyon 3e', 'Lyon 4e', 'Lyon 5e', 'Lyon 6e', 'Lyon 7e', 'Lyon 8e', 'Lyon 9e', 'Villeurbanne'];
const NEIGHBORS = [
    'Lyon 1er' => ['Lyon 2e', 'Lyon 3e', 'Lyon 4e', 'Lyon 5e', 'Lyon 6e'],
    'Lyon 2e' => ['Lyon 1er', 'Lyon 3e', 'Lyon 5e', 'Lyon 7e'],
    'Lyon 3e' => ['Lyon 1er', 'Lyon 2e', 'Lyon 6e', 'Lyon 7e', 'Lyon 8e', 'Villeurbanne'],
    'Lyon 4e' => ['Lyon 1er', 'Lyon 9e'],
    'Lyon 5e' => ['Lyon 1er', 'Lyon 2e', 'Lyon 9e'],
    'Lyon 6e' => ['Lyon 1er', 'Lyon 3e', 'Villeurbanne'],
    'Lyon 7e' => ['Lyon 2e', 'Lyon 3e', 'Lyon 8e'],
    'Lyon 8e' => ['Lyon 3e', 'Lyon 7e'],
    'Lyon 9e' => ['Lyon 1er', 'Lyon 4e', 'Lyon 5e'],
    'Villeurbanne' => ['Lyon 3e', 'Lyon 6e'],
];
// Pas de liens ni de numéros dans les textes (anti-arnaque)
const FORBIDDEN = '/(https?:\/\/|www\.|\.(com|fr|net|io)\b|@\w|(?:\d[\s.-]?){8,})/iu';

function place_label(array $u): string { return $u['city'] ? trim($u['city'] . ' ' . ($u['district'] ?? '')) : ''; }
function split_place(string $label): array {
    if (!in_array($label, PLACES, true)) fail('Choisissez votre arrondissement.');
    return $label === 'Villeurbanne' ? ['Villeurbanne', ''] : ['Lyon', substr($label, 5)];
}
function age(string $birthdate): ?int {
    $d = date_create($birthdate);
    return $d ? (int) $d->diff(date_create('today'))->y : null;
}
// Nettoie un texte libre ; $public = refuse liens et numéros
function clean_text($s, int $max, bool $public = true): string {
    $s = trim(preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', (string) $s));
    if (mb_strlen($s) > $max) fail("Texte trop long ($max caractères maximum).");
    if ($public && preg_match(FORBIDDEN, $s)) fail('Pas de liens ni de numéros.');
    return $s;
}
function json_list($v): array { return is_array($v) ? array_values($v) : (json_decode((string) $v, true) ?: []); }
function settings_of(array $u): array {
    return array_merge(['discreet' => false, 'paused' => false, 'notifMessages' => true, 'notifInterest' => true, 'notifDaily' => true], json_decode((string) $u['settings'], true) ?: []);
}
