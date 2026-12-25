import { assetUrl } from '../utils/assetUrl';

export interface StrongsLexiconEntry {
  code: string;
  original: string;
  transliteration: string;
  ghtGloss: string;
  englishTranslations: string;
  definition: string;
  language: 'Greek' | 'Hebrew';
}

// Comprehensive Strong's Greek & Hebrew lexicon matching Strong's numbers cited across
// Garth D. Wiebe's 101 essays and the 27-book GHT New Testament reader to original words,
// literal GHT renderings, and standard English Bible translations (KJV / ESV / NASB / WEB).
const RAW_LEXICON: Omit<StrongsLexiconEntry, 'language'>[] = [
  { code: 'G1', original: 'Α, α', transliteration: 'Alpha', ghtGloss: 'Alpha (first letter)', englishTranslations: 'Alpha', definition: 'First letter of the Greek alphabet; symbolically the beginning.' },
  { code: 'G22', original: 'ἄγιος / ἁγιότης', transliteration: 'hagiotēs', ghtGloss: 'holiness / set-apartness', englishTranslations: 'holiness', definition: 'Sacredness, set-apart moral purity.' },
  { code: 'G26', original: 'ἀγάπη', transliteration: 'agapē', ghtGloss: 'love (covenantal, volitional)', englishTranslations: 'love, charity (KJV)', definition: 'Self-giving, obedient devotion demonstrated in action (2 John 1:6).' },
  { code: 'G32', original: 'ἄγγελος', transliteration: 'angelos', ghtGloss: 'messenger / angel', englishTranslations: 'angel, messenger', definition: 'One sent to announce a message, either human or heavenly.' },
  { code: 'G69', original: 'ἀγρυπνέω', transliteration: 'agrypneō', ghtGloss: 'keep-watch-sleeplessly', englishTranslations: 'watch, keep watch, stay alert', definition: 'To stay awake and keep vigilant shepherdly watch.' },
  { code: 'G88', original: 'ἀδιάλειπτος', transliteration: 'adialeiptos', ghtGloss: 'un-leaving-between / unceasing', englishTranslations: 'unceasing, without ceasing', definition: 'Continual, without intermission.' },
  { code: 'G89', original: 'ἀδιαλείπτως', transliteration: 'adialeiptōs', ghtGloss: 'unceasingly', englishTranslations: 'without ceasing, constantly', definition: 'Persistently and continually.' },
  { code: 'G138', original: 'αἱρέομαι', transliteration: 'haireomai', ghtGloss: 'choose / take for oneself', englishTranslations: 'choose, prefer', definition: 'To select or choose deliberately.' },
  { code: 'G154', original: 'αἰτέω', transliteration: 'aiteō', ghtGloss: 'ask / request', englishTranslations: 'ask, beg, request, desire', definition: 'To ask, petition, or call for.' },
  { code: 'G156', original: 'αἰτία', transliteration: 'aitia', ghtGloss: 'cause / charge / reason', englishTranslations: 'cause, reason, accusation, crime', definition: 'Ground, reason, or legal ground of accusation.' },
  { code: 'G166', original: 'αἰώνιος', transliteration: 'aiōnios', ghtGloss: 'age-long / eternal', englishTranslations: 'eternal, everlasting, forever', definition: 'Pertaining to an age or unending duration belonging to the coming age of God.' },
  { code: 'G189', original: 'ἀκοή', transliteration: 'akoē', ghtGloss: 'hearing / report', englishTranslations: 'hearing, report, message, rumor', definition: 'The faculty of hearing, or the spoken message/report heard (Rom 10:17).' },
  { code: 'G191', original: 'ἀκούω', transliteration: 'akouō', ghtGloss: 'hear / listen', englishTranslations: 'hear, listen, understand', definition: 'To hear with the ear or pay heed to what is spoken.' },
  { code: 'G225', original: 'ἀλήθεια', transliteration: 'alētheia', ghtGloss: 'truth / un-hidden reality', englishTranslations: 'truth, truly, verity', definition: 'Objective, revealed reality as opposed to concealment or falsehood.' },
  { code: 'G302', original: 'ἄν', transliteration: 'an', ghtGloss: '[contingency particle]', englishTranslations: 'ever, soever, would, might', definition: 'Untranslatable modal particle marking contingency or generality.' },
  { code: 'G318', original: 'ἀνάγκη', transliteration: 'anankē', ghtGloss: 'necessity / compulsion', englishTranslations: 'necessity, compulsion, distress', definition: 'Constraint or forced necessity devoid of willing consent.' },
  { code: 'G435', original: 'ἀνήρ', transliteration: 'anēr', ghtGloss: 'man / male / husband', englishTranslations: 'man, husband, sir', definition: 'Adult male human being; context determines "husband."' },
  { code: 'G473', original: 'ἀντί', transliteration: 'anti', ghtGloss: 'instead-of / in-exchange-for', englishTranslations: 'for, instead of, in place of', definition: 'Preposition denoting substitution, correspondence, or exchange.' },
  { code: 'G530', original: 'ἅπαξ', transliteration: 'hapax', ghtGloss: 'once-for-all', englishTranslations: 'once, once for all', definition: 'Single completed occurrence requiring no repetition (Jude 1:3).' },
  { code: 'G575', original: 'ἀπό', transliteration: 'apo', ghtGloss: 'away-from / off-from', englishTranslations: 'from, of, away from, by', definition: 'Preposition denoting separation or departure from a point.' },
  { code: 'G582', original: 'ἀπογραφή', transliteration: 'apographē', ghtGloss: 'off-writing / registration', englishTranslations: 'taxing (KJV), census, registration', definition: 'Official enrollment or census register.' },
  { code: 'G583', original: 'ἀπογράφω', transliteration: 'apographō', ghtGloss: 'write-off / enroll', englishTranslations: 'be taxed (KJV), register, enroll', definition: 'To enter names into a public list or register.' },
  { code: 'G591', original: 'ἀποδίδωμι', transliteration: 'apodidōmi', ghtGloss: 'give-back / render / repay', englishTranslations: 'give, render, repay, reward, pay', definition: 'To give back what is due, render an account, or repay.' },
  { code: 'G601', original: 'ἀποκαλύπτω', transliteration: 'apokalyptō', ghtGloss: 'un-veil / uncover', englishTranslations: 'reveal, uncover', definition: 'To pull back the veil and disclose what was hidden.' },
  { code: 'G602', original: 'ἀποκάλυψις', transliteration: 'apokalypsis', ghtGloss: 'unveiling / uncovering', englishTranslations: 'revelation, appearing, coming', definition: 'Uncovering or clear disclosure (Rev 1:1).' },
  { code: 'G622', original: 'ἀπόλλυμι', transliteration: 'apollymi', ghtGloss: 'destroy / ruin / perish', englishTranslations: 'perish, destroy, lose, be lost', definition: 'To bring to ruin, destroy, or (middle) suffer destruction/loss.' },
  { code: 'G630', original: 'ἀπολύω', transliteration: 'apolyō', ghtGloss: 'loose-away / send-away / release', englishTranslations: 'put away (KJV), divorce, release, dismiss', definition: 'Literally "loose away" or dismiss; used for sending away a spouse or releasing a prisoner.' },
  { code: 'G646', original: 'ἀποστασία', transliteration: 'apostasia', ghtGloss: 'standing-away / departure', englishTranslations: 'falling away, rebellion, apostasy', definition: 'Defection, departure, or standing off from a prior position.' },
  { code: 'G647', original: 'ἀποστάσιον', transliteration: 'apostasion', ghtGloss: 'standing-away-document', englishTranslations: 'bill of divorcement (KJV), certificate of divorce', definition: 'Written notice of dismissal/separation.' },
  { code: 'G649', original: 'ἀποστέλλω', transliteration: 'apostellō', ghtGloss: 'send-off / commission', englishTranslations: 'send, send forth, send away', definition: 'To dispatch someone on a defined mission with delegated authority.' },
  { code: 'G651', original: 'ἀποστολή', transliteration: 'apostolē', ghtGloss: 'sending-off / commission', englishTranslations: 'apostleship', definition: 'The office or mission of being sent off.' },
  { code: 'G652', original: 'ἀπόστολος', transliteration: 'apostolos', ghtGloss: 'sent-off-one / messenger', englishTranslations: 'apostle, messenger, he that is sent', definition: 'Literally a commissioned delegate or sent-out messenger.' },
  { code: 'G654', original: 'ἀποστρέφω', transliteration: 'apostrephō', ghtGloss: 'turn-away / return', englishTranslations: 'turn away, put back, pervert', definition: 'To turn back or turn away from.' },
  { code: 'G714', original: 'ἀρκέω', transliteration: 'arkeō', ghtGloss: 'suffice / be-enough', englishTranslations: 'be sufficient, be content, enough', definition: 'To be strong enough, suffice, or be satisfied.' },
  { code: 'G769', original: 'ἀσθένεια', transliteration: 'astheneia', ghtGloss: 'without-strength / weakness', englishTranslations: 'weakness, infirmity, sickness', definition: 'Lack of strength (a + sthenos); physical or moral frailty.' },
  { code: 'G846', original: 'αὐτός', transliteration: 'autos', ghtGloss: 'same / self (3rd-person pronoun)', englishTranslations: 'he, she, it, they, same, self', definition: 'Intensive/identity pronoun ("same/self"); used as the Greek third-person pronoun.' },
  { code: 'G859', original: 'ἄφεσις', transliteration: 'aphesis', ghtGloss: 'sending-away / release', englishTranslations: 'forgiveness, remission, liberty, deliverance', definition: 'Release from bondage, debt, or guilt.' },
  { code: 'G863', original: 'ἀφίημι', transliteration: 'aphiēmi', ghtGloss: 'send-away / release / let-go', englishTranslations: 'forgive, leave, let go, forsake, permit', definition: 'From apo + hiēmi: to send off, release a debt, or leave behind.' },
  { code: 'G906', original: 'βάλλω', transliteration: 'ballō', ghtGloss: 'throw / cast / put', englishTranslations: 'cast, throw, put, lay, pour', definition: 'To throw, cast, or place (with varying force).' },
  { code: 'G907', original: 'βαπτίζω', transliteration: 'baptizō', ghtGloss: 'immerse / dip / submerge', englishTranslations: 'baptize, wash', definition: 'To dip, plunge, or immerse completely (not sprinkle).' },
  { code: 'G908', original: 'βάπτισμα', transliteration: 'baptisma', ghtGloss: 'immersion-effect / baptism', englishTranslations: 'baptism', definition: 'The result/act of immersion (-ma suffix).' },
  { code: 'G909', original: 'βαπτισμός', transliteration: 'baptismos', ghtGloss: 'immersing / ceremonial washing', englishTranslations: 'washing, baptism', definition: 'The process of dipping or ritual washing.' },
  { code: 'G910', original: 'Βαπτιστής', transliteration: 'Baptistēs', ghtGloss: 'Immerser', englishTranslations: 'Baptist', definition: 'Title of John as the one who immerses.' },
  { code: 'G911', original: 'βάπτω', transliteration: 'baptō', ghtGloss: 'dip / dye', englishTranslations: 'dip', definition: 'Root verb meaning to dip in liquid or dye cloth.' },
  { code: 'G966', original: 'Βηθσαϊδά', transliteration: 'Bēthsaida', ghtGloss: 'Bethsaida', englishTranslations: 'Bethsaida', definition: 'Galilean fishing town ("house of fishing").' },
  { code: 'G968', original: 'βῆμα', transliteration: 'bēma', ghtGloss: 'step / raised-platform / judgment-seat', englishTranslations: 'judgment seat, throne, foot-breadth', definition: 'Raised tribunal platform from which decisions or awards were announced.' },
  { code: 'G970', original: 'βία', transliteration: 'bia', ghtGloss: 'force / violence', englishTranslations: 'violence, force', definition: 'Physical force or compulsion.' },
  { code: 'G994', original: 'βοάω', transliteration: 'boaō', ghtGloss: 'cry-out / shout', englishTranslations: 'cry, cry out', definition: 'To call aloud or shout urgently.' },
  { code: 'G1014', original: 'βούλομαι', transliteration: 'boulomai', ghtGloss: 'will / intend / deliberate-wish', englishTranslations: 'will, wish, want, intend, be willing', definition: 'Deliberate intention or settled inclination (studied in bouletai.htm, 1 Cor 12:11).' },
  { code: 'G1060', original: 'γαμέω', transliteration: 'gameō', ghtGloss: 'marry / join-in-marriage', englishTranslations: 'marry', definition: 'To enter into a marital union.' },
  { code: 'G1061', original: 'γαμίζω', transliteration: 'gamizō', ghtGloss: 'give-in-marriage', englishTranslations: 'give in marriage', definition: 'To give a daughter in marriage.' },
  { code: 'G1062', original: 'γάμος', transliteration: 'gamos', ghtGloss: 'wedding / marriage-feast', englishTranslations: 'wedding, marriage, marriage feast', definition: 'Wedding celebration or marital union.' },
  { code: 'G1080', original: 'γεννάω', transliteration: 'gennaō', ghtGloss: 'beget / give-birth-to', englishTranslations: 'beget, be born, bring forth', definition: 'To father, conceive, or bring forth offspring (John 3:3).' },
  { code: 'G1096', original: 'γίνομαι', transliteration: 'ginomai', ghtGloss: 'become / come-to-be', englishTranslations: 'be, become, come to pass, happen', definition: 'To come into existence or enter a new state.' },
  { code: 'G1097', original: 'γινώσκω', transliteration: 'ginōskō', ghtGloss: 'know / come-to-know', englishTranslations: 'know, understand, perceive, recognize', definition: 'Experiential or relational knowledge.' },
  { code: 'G1108', original: 'γνῶσις', transliteration: 'gnōsis', ghtGloss: 'knowledge / knowing', englishTranslations: 'knowledge, science (KJV)', definition: 'Knowledge or understanding (1 Cor 13:8).' },
  { code: 'G1121', original: 'γράμμα', transliteration: 'gramma', ghtGloss: 'written-character / letter', englishTranslations: 'letter, writing, learning, scripture', definition: 'A written letter or document (-ma result of graphō).' },
  { code: 'G1122', original: 'γραμματεύς', transliteration: 'grammateus', ghtGloss: 'writer / scribe', englishTranslations: 'scribe, town clerk', definition: 'Professional copyist or legal expert in the Mosaic Law.' },
  { code: 'G1124', original: 'γραφή', transliteration: 'graphē', ghtGloss: 'writing / Scripture', englishTranslations: 'Scripture, writing', definition: 'Sacred written text, specifically the inspired Scriptures (2 Tim 3:16).' },
  { code: 'G1125', original: 'γράφω', transliteration: 'graphō', ghtGloss: 'write / inscribe', englishTranslations: 'write, describe', definition: 'To trace letters or compose in writing.' },
  { code: 'G1135', original: 'γυνή', transliteration: 'gynē', ghtGloss: 'woman / wife', englishTranslations: 'woman, wife', definition: 'Adult female human; Koine Greek uses one word for both "woman" and "wife."' },
  { code: 'G1162', original: 'δέησις', transliteration: 'deēsis', ghtGloss: 'necessitation / entreaty / petition', englishTranslations: 'prayer, supplication, request', definition: 'Urgent asking arising from a felt need.' },
  { code: 'G1189', original: 'δέομαι', transliteration: 'deomai', ghtGloss: 'need / entreat / beg', englishTranslations: 'pray, beseech, beg, ask', definition: 'To lack or earnestly request help.' },
  { code: 'G1210', original: 'δέω', transliteration: 'deō', ghtGloss: 'bind / tie', englishTranslations: 'bind, tie, wind, knit', definition: 'To fasten or bind with cords or obligation.' },
  { code: 'G1223', original: 'διά', transliteration: 'dia', ghtGloss: 'through / on-account-of', englishTranslations: 'through, by, because of, for', definition: 'With genitive: "through" (instrument/channel); with accusative: "because of."' },
  { code: 'G1244', original: 'διαιρέω', transliteration: 'diaireō', ghtGloss: 'divide-apart / distribute', englishTranslations: 'divide, distribute, apportion', definition: 'To separate and distribute among individuals (1 Cor 12:11).' },
  { code: 'G1248', original: 'διακονία', transliteration: 'diakonia', ghtGloss: 'service / table-waiting / ministry', englishTranslations: 'ministry, service, serving, relief', definition: 'Practical, humble service to others—never a clerical caste.' },
  { code: 'G1252', original: 'διακρίνω', transliteration: 'diakrinō', ghtGloss: 'judge-through / discern / waver', englishTranslations: 'doubt, discern, judge, waver, distinguish', definition: 'To separate thoroughly; in middle/passive, to be divided in mind or doubt.' },
  { code: 'G1301', original: 'διατηρέω', transliteration: 'diatēreō', ghtGloss: 'guard-through / keep-carefully', englishTranslations: 'keep, preserve carefully', definition: 'To guard or keep closely.' },
  { code: 'G1320', original: 'διδάσκαλος', transliteration: 'didaskalos', ghtGloss: 'teacher / instructor', englishTranslations: 'teacher, master (KJV)', definition: 'One who instructs others in Scripture and truth (Eph 4:11).' },
  { code: 'G1325', original: 'δίδωμι', transliteration: 'didōmi', ghtGloss: 'give / grant', englishTranslations: 'give, grant, deliver, put', definition: 'To give freely, bestow, or commit.' },
  { code: 'G1344', original: 'δικαιόω', transliteration: 'dikaioō', ghtGloss: 'declare-righteous / justify', englishTranslations: 'justify, declare righteous, acquit', definition: 'Forensic declaration of right standing before God (Gal 2:16).' },
  { code: 'G1365', original: 'διστάζω', transliteration: 'distazō', ghtGloss: 'stand-in-two-ways / hesitate', englishTranslations: 'doubt, hesitate', definition: 'Literally "two-stance"—hesitating between two choices (Matt 14:31).' },
  { code: 'G1381', original: 'δοκιμάζω', transliteration: 'dokimazō', ghtGloss: 'test-to-prove / assay', englishTranslations: 'prove, test, examine, approve', definition: 'Metallurgist term for assaying metal to verify genuineness (1 Thess 5:21).' },
  { code: 'G1390', original: 'δόμα', transliteration: 'doma', ghtGloss: 'gift-effect / present', englishTranslations: 'gift', definition: 'Concrete gift or present (-ma suffix).' },
  { code: 'G1397', original: 'δουλεία', transliteration: 'douleia', ghtGloss: 'slavery / bondage', englishTranslations: 'bondage, slavery', definition: 'Condition of being a bond-servant or slave.' },
  { code: 'G1401', original: 'δοῦλος', transliteration: 'doulos', ghtGloss: 'slave / bond-servant', englishTranslations: 'servant, bondservant, slave', definition: 'One completely owned by and devoted to a master (Rev 1:1).' },
  { code: 'G1410', original: 'δύναμαι', transliteration: 'dynamai', ghtGloss: 'be-able / have-power', englishTranslations: 'be able, can, may', definition: 'To possess inherent capability or power to act.' },
  { code: 'G1411', original: 'δύναμις', transliteration: 'dynamis', ghtGloss: 'power / ability / mighty-work', englishTranslations: 'power, might, strength, miracle', definition: 'Inherent power, capacity, or miraculous demonstration.' },
  { code: 'G1413', original: 'δυνάστης', transliteration: 'dynastēs', ghtGloss: 'potentate / ruler', englishTranslations: 'potentate, sovereign, ruler, official', definition: 'Holder of high power or authority.' },
  { code: 'G1415', original: 'δυνατός', transliteration: 'dynatos', ghtGloss: 'powerful / able / possible', englishTranslations: 'mighty, able, strong, possible', definition: 'Capable, mighty, or feasible.' },
  { code: 'G1431', original: 'δωρεά', transliteration: 'dōrea', ghtGloss: 'free-gift', englishTranslations: 'gift, free gift', definition: 'Unmerited bounty bestowed freely.' },
  { code: 'G1434', original: 'δώρημα', transliteration: 'dōrēma', ghtGloss: 'gift-bestowal', englishTranslations: 'gift', definition: 'The concrete gift bestowed (James 1:17).' },
  { code: 'G1435', original: 'δῶρον', transliteration: 'dōron', ghtGloss: 'gift / offering', englishTranslations: 'gift, offering', definition: 'Gift or present (Eph 2:8).' },
  { code: 'G1437', original: 'ἐάν', transliteration: 'ean', ghtGloss: 'if [contingent]', englishTranslations: 'if, though, when', definition: 'Conditional particle introducing a real third-class contingency.' },
  { code: 'G1453', original: 'ἐγείρω', transliteration: 'egeirō', ghtGloss: 'rouse / raise-up / awaken', englishTranslations: 'raise, rise, arise, awake', definition: 'To awaken from sleep or raise from the dead.' },
  { code: 'G1504', original: 'εἰκών', transliteration: 'eikōn', ghtGloss: 'image / likeness', englishTranslations: 'image, likeness, form', definition: 'Visible representation or likeness (Rom 8:29).' },
  { code: 'G1519', original: 'εἰς', transliteration: 'eis', ghtGloss: 'into / toward', englishTranslations: 'into, unto, to, for, in', definition: 'Directional preposition denoting motion into or goal toward.' },
  { code: 'G1537', original: 'ἐκ / ἐξ', transliteration: 'ek / ex', ghtGloss: 'out-of / from-within', englishTranslations: 'of, from, out of, by', definition: 'Preposition denoting origin or emergence out from within.' },
  { code: 'G1544', original: 'ἐκβάλλω', transliteration: 'ekballō', ghtGloss: 'cast-out / thrust-out / send-out', englishTranslations: 'cast out, drive out, send out, bring forth', definition: 'Ek (out) + ballō (throw): to expel or send forth urgently (Matt 9:38).' },
  { code: 'G1577', original: 'ἐκκλησία', transliteration: 'ekklēsia', ghtGloss: 'called-out-assembly / out-calling', englishTranslations: 'church, assembly, congregation', definition: 'Ek (out of) + kaleō (call): a gathered assembly of people—never a physical building (Matt 16:18).' },
  { code: 'G1595', original: 'ἑκούσιον', transliteration: 'hekousion', ghtGloss: 'voluntary-choice', englishTranslations: 'willingly, voluntary, of your own accord', definition: 'Freely willed goodness without coercion (Phlm 1:14).' },
  { code: 'G1596', original: 'ἑκουσίως', transliteration: 'hekousiōs', ghtGloss: 'voluntarily / willingly', englishTranslations: 'willingly, deliberately', definition: 'Acting by free personal choice (1 Pet 5:2).' },
  { code: 'G1650', original: 'ἔλεγχος', transliteration: 'elenchos', ghtGloss: 'proving-evidence / conviction', englishTranslations: 'evidence (KJV), conviction (ESV/NASB), proof', definition: 'Convincing proof or demonstration of unseen realities (Heb 11:1).' },
  { code: 'G1722', original: 'ἐν', transliteration: 'en', ghtGloss: 'in / within / among', englishTranslations: 'in, by, with, among, at', definition: 'Preposition of sphere, location inside, or association.' },
  { code: 'G1754', original: 'ἐνεργέω', transliteration: 'energeō', ghtGloss: 'work-in / energize / operate', englishTranslations: 'work, be active, empower, produce', definition: 'En (in) + ergon (work): active inward operation (1 Cor 12:11).' },
  { code: 'G1793', original: 'ἐντυγχάνω', transliteration: 'entynchanō', ghtGloss: 'occur-in / appeal / intercede', englishTranslations: 'make intercession, appeal, petition', definition: 'To meet with someone on behalf of another.' },
  { code: 'G1849', original: 'ἐξουσία', transliteration: 'exousia', ghtGloss: 'out-of-being / right / authority', englishTranslations: 'authority, power, right, jurisdiction', definition: 'Delegated right, liberty, or jurisdiction to act.' },
  { code: 'G1864', original: 'ἐπαγωνίζομαι', transliteration: 'epagōnizomai', ghtGloss: 'contend-earnestly-upon', englishTranslations: 'earnestly contend (KJV), contend (ESV/NASB)', definition: 'Athletic metaphor: striving vigilantly to defend the faith (Jude 1:3).' },
  { code: 'G1882', original: 'ἐπανόρθωσις', transliteration: 'epanorthōsis', ghtGloss: 'setting-upright-again', englishTranslations: 'correction, restoration', definition: 'Restoring to an upright, straight posture (2 Tim 3:16).' },
  { code: 'G1909', original: 'ἐπί', transliteration: 'epi', ghtGloss: 'upon / over / at', englishTranslations: 'on, upon, over, at, against', definition: 'Preposition denoting position upon, basis, or direction.' },
  { code: 'G1921', original: 'ἐπιγινώσκω', transliteration: 'epiginōskō', ghtGloss: 'know-fully / recognize', englishTranslations: 'know, recognize, understand fully', definition: 'Clear, thorough recognition or knowledge.' },
  { code: 'G1922', original: 'ἐπίγνωσις', transliteration: 'epignōsis', ghtGloss: 'full-knowledge / upon-knowledge', englishTranslations: 'knowledge, full knowledge, true knowledge', definition: 'Deep, precise experiential knowledge of truth (1 Tim 2:4).' },
  { code: 'G1937', original: 'ἐπιθυμέω', transliteration: 'epithymeō', ghtGloss: 'set-passion-upon / strongly-desire', englishTranslations: 'desire, covet, lust, long for', definition: 'Strong longing or desire (good or bad depending on context).' },
  { code: 'G1994', original: 'ἐπιστρέφω', transliteration: 'epistrephō', ghtGloss: 'turn-upon / turn-around / return', englishTranslations: 'turn, return, convert, turn again', definition: 'To turn around physically or morally toward God.' },
  { code: 'G2014', original: 'ἐπιφαίνω', transliteration: 'epiphainō', ghtGloss: 'shine-upon / appear', englishTranslations: 'appear, give light', definition: 'To come into clear public view (Titus 2:11).' },
  { code: 'G2041', original: 'ἔργον', transliteration: 'ergon', ghtGloss: 'work / deed / labor', englishTranslations: 'work, deed, action, labor', definition: 'An action, task, or completed work (Gal 2:16; Eph 2:9).' },
  { code: 'G2065', original: 'ἐρωτάω', transliteration: 'erōtaō', ghtGloss: 'ask / question / request', englishTranslations: 'ask, request, question, beseech', definition: 'To ask a question or make a request.' },
  { code: 'G2098', original: 'εὐαγγέλιον', transliteration: 'euangelion', ghtGloss: 'good-news / glad-message', englishTranslations: 'gospel, good news', definition: 'Eu (good) + angelia (message): the glad announcement of Christ.' },
  { code: 'G2099', original: 'εὐαγγελιστής', transliteration: 'euangelistēs', ghtGloss: 'good-news-proclaimer', englishTranslations: 'evangelist', definition: 'One who announces the good news (Eph 4:11).' },
  { code: 'G2171', original: 'εὐχή', transliteration: 'euchē', ghtGloss: 'vow / wish-prayer', englishTranslations: 'prayer, vow', definition: 'Solemn wish, vow, or prayer offered to God.' },
  { code: 'G2172', original: 'εὔχομαι', transliteration: 'euchomai', ghtGloss: 'wish / pray', englishTranslations: 'pray, wish, would to God', definition: 'To express an earnest wish or prayer.' },
  { code: 'G2222', original: 'ζωή', transliteration: 'zōē', ghtGloss: 'life', englishTranslations: 'life', definition: 'Vital physical or eternal spiritual life (John 3:16).' },
  { code: 'G2233', original: 'ἡγέομαι', transliteration: 'hēgeomai', ghtGloss: 'lead / go-before / consider', englishTranslations: 'leader, chief, count, consider, esteem', definition: 'To go before as a guide/example, or reckon in mind—not a hierarchical ruler (Heb 13:17).' },
  { code: 'G2309', original: 'θέλω', transliteration: 'thelō', ghtGloss: 'will / desire / wish', englishTranslations: 'will, wish, want, desire', definition: 'To desire, incline toward, or exercise willing choice (1 Tim 2:4).' },
  { code: 'G2315', original: 'θεόπνευστος', transliteration: 'theopneustos', ghtGloss: 'God-breathed', englishTranslations: 'given by inspiration of God (KJV), breathed out by God (ESV), inspired (NASB)', definition: 'Theos (God) + pneō (breathe): breathed out directly by God (2 Tim 3:16).' },
  { code: 'G2323', original: 'θεραπεύω', transliteration: 'therapeuō', ghtGloss: 'attend / serve / cure-medically', englishTranslations: 'heal, cure, worship, serve', definition: 'To care for, attend to, or restore to health.' },
  { code: 'G2372', original: 'θυμός', transliteration: 'thymos', ghtGloss: 'boiling-passion / wrath / anger', englishTranslations: 'wrath, fury, anger, rage', definition: 'Intense outburst of passion or fierce anger.' },
  { code: 'G2386', original: 'ἴαμα', transliteration: 'iama', ghtGloss: 'cure-effect / remedy', englishTranslations: 'healing, healings', definition: 'Noun with -ma suffix denoting the concrete cure/remedy produced (1 Cor 12:9, 28, 30; studied in iama.htm).' },
  { code: 'G2390', original: 'ἰάομαι', transliteration: 'iaomai', ghtGloss: 'cure / heal / make-whole', englishTranslations: 'heal, cure, make whole', definition: 'Verb meaning to cure physical illness or restore spiritually.' },
  { code: 'G2392', original: 'ἴασις', transliteration: 'iasis', ghtGloss: 'curing-process / healing', englishTranslations: 'healing, cure', definition: 'Action/process of healing (-sis suffix), distinct from iama (-ma result).' },
  { code: 'G2395', original: 'ἰατρός', transliteration: 'iatros', ghtGloss: 'healer / physician', englishTranslations: 'physician, doctor', definition: 'Medical practitioner or healer.' },
  { code: 'G2433', original: 'ἱλάσκομαι', transliteration: 'hilaskomai', ghtGloss: 'be-merciful / propitiate', englishTranslations: 'be merciful, make propitiation, make reconciliation', definition: 'To show gracious favor or make expiation/propitiation.' },
  { code: 'G2434', original: 'ἱλασμός', transliteration: 'hilasmos', ghtGloss: 'propitiation / atoning-means', englishTranslations: 'propitiation, atoning sacrifice', definition: 'Means of appeasing wrath and removing sin (1 John 2:2).' },
  { code: 'G2435', original: 'ἱλαστήριον', transliteration: 'hilastērion', ghtGloss: 'mercy-seat / propitiation-place', englishTranslations: 'mercy seat, propitiation, sacrifice of atonement', definition: 'Cover of the Ark of the Covenant; Christ as the place of atonement (Rom 3:25).' },
  { code: 'G2443', original: 'ἵνα', transliteration: 'hina', ghtGloss: 'in-order-that / so-that', englishTranslations: 'that, in order that, so that', definition: 'Purpose or result conjunction.' },
  { code: 'G2476', original: 'ἵστημι', transliteration: 'histēmi', ghtGloss: 'stand / cause-to-stand / establish', englishTranslations: 'stand, set, establish, appoint', definition: 'To place upright or stand firm.' },
  { code: 'G2511', original: 'καθαρίζω', transliteration: 'katharizō', ghtGloss: 'cleanse / purify', englishTranslations: 'cleanse, make clean, purify', definition: 'To make clean ceremonially or morally (1 John 1:9).' },
  { code: 'G2525', original: 'καθίστημι', transliteration: 'kathistēmi', ghtGloss: 'set-down / appoint / constitute', englishTranslations: 'appoint, set, make, put in charge', definition: 'To place in a role, conduct, or constitute.' },
  { code: 'G2532', original: 'καί', transliteration: 'kai', ghtGloss: 'and / also / even', englishTranslations: 'and, also, even, both', definition: 'Primary Greek coordinating conjunction.' },
  { code: 'G2537', original: 'καινός', transliteration: 'kainos', ghtGloss: 'new [in quality]', englishTranslations: 'new, fresh', definition: 'Qualitatively new or unprecedented (2 Cor 5:17), distinct from neos (recent in time).' },
  { code: 'G2564', original: 'καλέω', transliteration: 'kaleō', ghtGloss: 'call / summon / name', englishTranslations: 'call, name, invite, summon', definition: 'To call aloud, invite, or designate by name.' },
  { code: 'G2596', original: 'κατά', transliteration: 'kata', ghtGloss: 'down / against / according-to', englishTranslations: 'according to, against, throughout, by', definition: 'With genitive: "down from / against"; with accusative: "according to / throughout."' },
  { code: 'G2598', original: 'καταβάλλω', transliteration: 'kataballō', ghtGloss: 'cast-down / lay-down', englishTranslations: 'cast down, strike down, lay (a foundation)', definition: 'Kata (down) + ballō (throw/lay): laying a foundation (Heb 6:1) or casting down.' },
  { code: 'G2673', original: 'καταργέω', transliteration: 'katargeō', ghtGloss: 'render-idle / put-out-of-employment', englishTranslations: 'vanish away (KJV), pass away (ESV), be done away (NASB), abolish', definition: 'Kata + argos (idle): to render inactive, unemployed, or obsolete (1 Cor 13:8; studied in katargeo.htm).' },
  { code: 'G2675', original: 'καταρτίζω', transliteration: 'katartizō', ghtGloss: 'fit-together / mend / equip', englishTranslations: 'equip, restore, mend, prepare, perfect', definition: 'To mend nets, set a bone, or thoroughly fit/equip saints for service.' },
  { code: 'G2722', original: 'κατέχω', transliteration: 'katechō', ghtGloss: 'hold-down / hold-fast / restrain', englishTranslations: 'hold fast, keep, restrain, seize', definition: 'To retain firmly or hold back (1 Thess 5:21).' },
  { code: 'G2821', original: 'κλῆσις', transliteration: 'klēsis', ghtGloss: 'calling / invitation', englishTranslations: 'calling, vocation', definition: 'Divine summons or station in life.' },
  { code: 'G2822', original: 'κλητός', transliteration: 'klētos', ghtGloss: 'called / invited', englishTranslations: 'called, invited', definition: 'Verbal adjective: invited or summoned.' },
  { code: 'G2917', original: 'κρίμα', transliteration: 'krima', ghtGloss: 'judgment-verdict / decision', englishTranslations: 'judgment, condemnation, lawsuit', definition: 'Result of judging (-ma suffix): a judicial verdict.' },
  { code: 'G2919', original: 'κρίνω', transliteration: 'krinō', ghtGloss: 'judge / distinguish / decide', englishTranslations: 'judge, decide, condemn, determine', definition: 'To separate, evaluate, and render a decision.' },
  { code: 'G2936', original: 'κτίζω', transliteration: 'ktizō', ghtGloss: 'create / form', englishTranslations: 'create, make', definition: 'To bring into being out of nothing (Col 1:16).' },
  { code: 'G2937', original: 'κτίσις', transliteration: 'ktisis', ghtGloss: 'creation / creature', englishTranslations: 'creation, creature, building', definition: 'Act or product of divine creation (2 Cor 5:17).' },
  { code: 'G2962', original: 'κύριος', transliteration: 'kyrios', ghtGloss: 'Lord / master / owner', englishTranslations: 'Lord, master, sir, owner', definition: 'Supreme owner, master, or sovereign Lord (translating YHWH in the LXX).' },
  { code: 'G2983', original: 'λαμβάνω', transliteration: 'lambanō', ghtGloss: 'take / receive', englishTranslations: 'receive, take, obtain, accept', definition: 'To actively take hold of or passively receive.' },
  { code: 'G3083', original: 'λύτρον', transliteration: 'lytron', ghtGloss: 'loosing-price / ransom', englishTranslations: 'ransom', definition: 'Payment made to loose/free a captive or slave (Matt 20:28).' },
  { code: 'G3084', original: 'λυτρόω', transliteration: 'lytroō', ghtGloss: 'loose-by-ransom / redeem', englishTranslations: 'redeem, liberate', definition: 'To release on payment of a ransom price (Titus 2:14).' },
  { code: 'G3085', original: 'λύτρωσις', transliteration: 'lytrōsis', ghtGloss: 'ransoming / redemption', englishTranslations: 'redemption, deliverance', definition: 'The act of liberating by ransom (Heb 9:12).' },
  { code: 'G3086', original: 'λυτρωτής', transliteration: 'lytrōtēs', ghtGloss: 'ransomer / redeemer', englishTranslations: 'deliverer, redeemer', definition: 'One who liberates or redeems (Acts 7:35).' },
  { code: 'G3089', original: 'λύω', transliteration: 'lyō', ghtGloss: 'loose / untie / dissolve', englishTranslations: 'loose, untie, destroy, break, dissolve', definition: 'To unbind, release, or break down.' },
  { code: 'G3114', original: 'μακροθυμέω', transliteration: 'makrothymeō', ghtGloss: 'be-long-tempered / patient', englishTranslations: 'be longsuffering (KJV), be patient (ESV/NASB)', definition: 'Makros (long) + thymos (temper): slow to anger, patiently enduring (2 Pet 3:9).' },
  { code: 'G3173', original: 'μέγας', transliteration: 'megas', ghtGloss: 'great / large', englishTranslations: 'great, large, loud, mighty', definition: 'Large in size, degree, or importance.' },
  { code: 'G3186', original: 'μειζότερος', transliteration: 'meizoteros', ghtGloss: 'greater-er [emphatic]', englishTranslations: 'greater', definition: 'Emphatic double comparative of megas (3 John 1:4).' },
  { code: 'G3306', original: 'μένω', transliteration: 'menō', ghtGloss: 'remain / abide / stay', englishTranslations: 'abide, remain, dwell, continue, stay', definition: 'To stay in place or endure steadfastly.' },
  { code: 'G3326', original: 'μετά', transliteration: 'meta', ghtGloss: 'with / after', englishTranslations: 'with, after, among', definition: 'With genitive: "with/among"; with accusative: "after."' },
  { code: 'G3340', original: 'μετανοέω', transliteration: 'metanoeō', ghtGloss: 'change-one’s-mind / think-after', englishTranslations: 'repent', definition: 'Meta (after/change) + noeō (mind): a genuine turning of mind and direction toward God (Mark 1:15).' },
  { code: 'G3341', original: 'μετάνοια', transliteration: 'metanoia', ghtGloss: 'change-of-mind', englishTranslations: 'repentance', definition: 'A decisive change of mind and heart (2 Pet 3:9).' },
  { code: 'G3349', original: 'μετεωρίζομαι', transliteration: 'meteōrizomai', ghtGloss: 'be-suspended-in-midair / anxious', englishTranslations: 'be of doubtful mind (KJV), worry, be anxious', definition: 'Suspended in midair like a ship tossed on waves—anxious suspense (Luke 12:29).' },
  { code: 'G3429', original: 'μοιχάομαι', transliteration: 'moichaomai', ghtGloss: 'commit-adultery', englishTranslations: 'commit adultery', definition: 'To violate marital covenant faithfulness (Matt 19:9).' },
  { code: 'G3439', original: 'μονογενής', transliteration: 'monogenēs', ghtGloss: 'uniquely-begotten / one-of-a-kind', englishTranslations: 'only begotten (KJV/NASB), only (ESV)', definition: 'Monos (only/unique) + genos (kind): uniquely born, one-of-a-kind Son (John 3:16).' },
  { code: 'G3498', original: 'νεκρός', transliteration: 'nekros', ghtGloss: 'dead / corpse', englishTranslations: 'dead', definition: 'Devoid of life, lifeless, or inoperative (James 2:17).' },
  { code: 'G3521', original: 'νηστεία', transliteration: 'nēsteia', ghtGloss: 'fasting / not-eating', englishTranslations: 'fasting, fast', definition: 'Voluntary abstention from food.' },
  { code: 'G3522', original: 'νηστεύω', transliteration: 'nēsteuō', ghtGloss: 'fast / abstain-from-food', englishTranslations: 'fast', definition: 'To abstain from food.' },
  { code: 'G3523', original: 'νῆστις', transliteration: 'nēstis', ghtGloss: 'fasting / unfed', englishTranslations: 'fasting, hungry', definition: 'Having gone without food.' },
  { code: 'G3539', original: 'νοέω', transliteration: 'noeō', ghtGloss: 'perceive-with-mind / understand', englishTranslations: 'understand, perceive, consider', definition: 'To grasp or discern with the mind.' },
  { code: 'G3563', original: 'νοῦς', transliteration: 'nous', ghtGloss: 'mind / intellect / understanding', englishTranslations: 'mind, understanding', definition: 'Faculty of reflective thought, reason, and moral judgment.' },
  { code: 'G3588', original: 'ὁ, ἡ, τό', transliteration: 'ho, hē, to', ghtGloss: 'the [definite article]', englishTranslations: 'the, this, who', definition: 'Greek definite article specifying identity, gender, number, and case.' },
  { code: 'G3618', original: 'οἰκοδομέω', transliteration: 'oikodomeō', ghtGloss: 'house-build / edify', englishTranslations: 'build, edify, build up', definition: 'Oikos (house) + domeō (build): to construct or strengthen (Matt 16:18).' },
  { code: 'G3670', original: 'ὁμολογέω', transliteration: 'homologeō', ghtGloss: 'say-the-same-word / agree / confess', englishTranslations: 'confess, acknowledge, profess, agree', definition: 'Homos (same) + legō (speak): openly speaking in agreement with God (1 John 1:9).' },
  { code: 'G3709', original: 'ὀργή', transliteration: 'orgē', ghtGloss: 'settled-wrath / indignation', englishTranslations: 'wrath, anger, indignation', definition: 'Settled, principled opposition and judicial wrath against evil.' },
  { code: 'G3724', original: 'ὁρίζω', transliteration: 'horizō', ghtGloss: 'mark-out-a-horizon / boundary / determine', englishTranslations: 'determine, appoint, declare, ordain', definition: 'Root of English "horizon": to draw a boundary or designate clearly.' },
  { code: 'G3778', original: 'οὗτος, αὕτη, τοῦτο', transliteration: 'houtos / touto', ghtGloss: 'this [neuter: touto]', englishTranslations: 'this, that, he, she, these', definition: 'Demonstrative pronoun; in Eph 2:8 neuter touto points to the whole clause of salvation, not feminine pistis.' },
  { code: 'G3779', original: 'οὕτως', transliteration: 'houtōs', ghtGloss: 'in-this-way / thus', englishTranslations: 'so, thus, in this manner', definition: 'Adverb of manner ("in this way," John 3:16).' },
  { code: 'G3853', original: 'παραγγέλλω', transliteration: 'parangellō', ghtGloss: 'pass-word-along / command / charge', englishTranslations: 'command, charge, instruct, direct', definition: 'Authoritative directive passed down (Acts 17:30).' },
  { code: 'G3860', original: 'παραδίδωμι', transliteration: 'paradidōmi', ghtGloss: 'hand-over / deliver / betray', englishTranslations: 'deliver, betray, hand over, entrust', definition: 'Para (beside) + didōmi (give): to hand over to another.' },
  { code: 'G3862', original: 'παράδοσις', transliteration: 'paradosis', ghtGloss: 'handed-down-teaching / tradition', englishTranslations: 'tradition, ordinance, teaching', definition: 'Instruction transmitted orally or in writing (2 Thess 2:15).' },
  { code: 'G3870', original: 'παρακαλέω', transliteration: 'parakaleō', ghtGloss: 'call-alongside / exhort / comfort', englishTranslations: 'comfort, exhort, encourage, urge, beseech', definition: 'Para (beside) + kaleō (call): to call alongside to urge or encourage.' },
  { code: 'G3956', original: 'πᾶς', transliteration: 'pas', ghtGloss: 'all / every / whole', englishTranslations: 'all, every, whole, everyone', definition: 'Totality or every individual within scope (1 Tim 2:4).' },
  { code: 'G3960', original: 'πατάσσω', transliteration: 'patassō', ghtGloss: 'strike / smite', englishTranslations: 'smite, strike', definition: 'To deal a sharp or fatal blow (Acts 12:23).' },
  { code: 'G3973', original: 'παύω', transliteration: 'pauō', ghtGloss: 'stop / cease-of-itself', englishTranslations: 'cease, stop, refrain', definition: 'To halt or come to a stop (1 Cor 13:8, middle voice).' },
  { code: 'G3982', original: 'πείθω', transliteration: 'peithō', ghtGloss: 'persuade / be-persuaded / have-confidence', englishTranslations: 'persuade, trust, obey (KJV/ESV/NASB in Heb 13:17), have confidence', definition: 'To win over by persuasion; passive/middle in Heb 13:17 means "be persuaded by" rather than blind institutional obedience (studied in ecclesiastical_authority.htm).' },
  { code: 'G4043', original: 'περιπατέω', transliteration: 'peripateō', ghtGloss: 'walk-around / conduct-one’s-life', englishTranslations: 'walk, live, behave', definition: 'Literally "walk about"; biblical idiom for daily conduct (2 John 1:6).' },
  { code: 'G4073', original: 'πέτρα', transliteration: 'petra', ghtGloss: 'bedrock / massive-rock', englishTranslations: 'rock', definition: 'Feminine noun for a massive bedrock ledge, distinct from Petros (Matt 16:18).' },
  { code: 'G4074', original: 'Πέτρος', transliteration: 'Petros', ghtGloss: 'Petros [detached stone]', englishTranslations: 'Peter', definition: 'Masculine proper name meaning a detached stone/pebble (Matt 16:18).' },
  { code: 'G4100', original: 'πιστεύω', transliteration: 'pisteuō', ghtGloss: 'trust / believe / rely-upon', englishTranslations: 'believe, trust, commit, entrust', definition: 'Active personal reliance and trust (John 3:16; Mark 1:15).' },
  { code: 'G4102', original: 'πίστις', transliteration: 'pistis', ghtGloss: 'faith / trust / faithfulness', englishTranslations: 'faith, belief, faithfulness, assurance', definition: 'Grounded trust or fidelity resting on God’s word (Eph 2:8; Heb 11:1).' },
  { code: 'G4137', original: 'πληρόω', transliteration: 'plēroō', ghtGloss: 'fill-full / fulfill / complete', englishTranslations: 'fulfill, fill, complete, accomplish', definition: 'To bring to fullness or completion (Mark 1:15).' },
  { code: 'G4138', original: 'πλήρωμα', transliteration: 'plērōma', ghtGloss: 'fullness / that-which-fills', englishTranslations: 'fullness, complement, patch', definition: 'Complete measure or fullness.' },
  { code: 'G4151', original: 'πνεῦμα', transliteration: 'pneuma', ghtGloss: 'spirit / breath / wind', englishTranslations: 'Spirit, spirit, wind, breath', definition: 'Wind, breath, non-material spirit, or God’s Holy Spirit (John 4:24).' },
  { code: 'G4154', original: 'πνέω', transliteration: 'pneō', ghtGloss: 'blow / breathe', englishTranslations: 'blow', definition: 'To blow as wind or breathe (John 3:8).' },
  { code: 'G4165', original: 'ποιμαίνω', transliteration: 'poimainō', ghtGloss: 'shepherd / tend-flock', englishTranslations: 'shepherd, feed, tend, rule', definition: 'To tend, feed, and care for sheep (1 Pet 5:2).' },
  { code: 'G4166', original: 'ποιμήν', transliteration: 'poimēn', ghtGloss: 'shepherd', englishTranslations: 'shepherd, pastor (KJV/ESV/NASB in Eph 4:11)', definition: 'Literally flock-tender ("pastor" is Latin for shepherd; studied in pastor.htm).' },
  { code: 'G4202', original: 'πορνεία', transliteration: 'porneia', ghtGloss: 'sexual-immorality', englishTranslations: 'fornication (KJV), sexual immorality (ESV/NASB)', definition: 'Any unlawful sexual relations outside covenant marriage (Matt 19:9).' },
  { code: 'G4253', original: 'πρό', transliteration: 'pro', ghtGloss: 'before / in-front-of', englishTranslations: 'before, prior to, above', definition: 'Preposition of priority in time, space, or rank.' },
  { code: 'G4267', original: 'προγινώσκω', transliteration: 'proginōskō', ghtGloss: 'know-beforehand / foreknow', englishTranslations: 'foreknow, know beforehand', definition: 'Pro (before) + ginōskō (know): knowing in advance (Rom 8:29).' },
  { code: 'G4309', original: 'προορίζω', transliteration: 'proorizō', ghtGloss: 'mark-out-horizon-beforehand', englishTranslations: 'predestinate (KJV), predestined (ESV/NASB), determine beforehand', definition: 'Pro (before) + horizō (set boundary): designating the destination beforehand (Rom 8:29; studied in predestination.htm).' },
  { code: 'G4314', original: 'πρός', transliteration: 'pros', ghtGloss: 'toward / face-to-face-with', englishTranslations: 'to, toward, with, for, against', definition: 'Directional motion or close orientation toward.' },
  { code: 'G4335', original: 'προσευχή', transliteration: 'proseuchē', ghtGloss: 'prayer-toward-God', englishTranslations: 'prayer', definition: 'Address or petition directed toward God.' },
  { code: 'G4336', original: 'προσεύχομαι', transliteration: 'proseuchomai', ghtGloss: 'pray-toward-God', englishTranslations: 'pray', definition: 'To speak or petition directly to God.' },
  { code: 'G4352', original: 'προσκυνέω', transliteration: 'proskyneō', ghtGloss: 'bow-in-reverence / kiss-toward', englishTranslations: 'worship, bow down', definition: 'To prostrate oneself in humble reverence—nothing in the word restricts worship to music (John 4:24; worship.htm).' },
  { code: 'G4394', original: 'προφητεία', transliteration: 'prophēteia', ghtGloss: 'forth-speaking / prophecy', englishTranslations: 'prophecy', definition: 'Spoken declaration of God’s revealed message (1 Cor 13:8).' },
  { code: 'G4396', original: 'προφήτης', transliteration: 'prophētēs', ghtGloss: 'forth-speaker / prophet', englishTranslations: 'prophet', definition: 'Spokesperson who declares God’s message (Eph 4:11).' },
  { code: 'G4567', original: 'Σατανᾶς', transliteration: 'Satanas', ghtGloss: 'Adversary / Satan', englishTranslations: 'Satan', definition: 'Transliteration of Hebrew satan ("adversary / accuser").' },
  { code: 'G4576', original: 'σέβομαι', transliteration: 'sebomai', ghtGloss: 'revere / stand-in-awe-of', englishTranslations: 'worship, be devout, revere', definition: 'Deep awe and religious reverence.' },
  { code: 'G4624', original: 'σκανδαλίζω', transliteration: 'skandalizō', ghtGloss: 'trip-up / cause-to-stumble', englishTranslations: 'offend (KJV), cause to stumble (ESV/NASB)', definition: 'To place a trap-stick or stumbling obstacle in someone’s path.' },
  { code: 'G4714', original: 'στάσις', transliteration: 'stasis', ghtGloss: 'standing / dissension / uprising', englishTranslations: 'insurrection, dissension, standing', definition: 'A stance, commotion, or factional conflict.' },
  { code: 'G4739', original: 'στήκω', transliteration: 'stēkō', ghtGloss: 'stand-firm', englishTranslations: 'stand fast, stand firm', definition: 'To remain steadfast and unshaken (2 Thess 2:15).' },
  { code: 'G4801', original: 'συζεύγνυμι', transliteration: 'syzeugnymi', ghtGloss: 'yoke-together', englishTranslations: 'join together', definition: 'Syn (together) + zeugnymi (yoke): joining a man and woman in marriage (Matt 19:6).' },
  { code: 'G4832', original: 'σύμμορφος', transliteration: 'symmorphos', ghtGloss: 'conformed-together-with', englishTranslations: 'conformed to', definition: 'Sharing the same inward form/likeness (Rom 8:29).' },
  { code: 'G4862', original: 'σύν', transliteration: 'syn', ghtGloss: 'together-with', englishTranslations: 'with, together with', definition: 'Preposition marking close union or accompaniment.' },
  { code: 'G4863', original: 'συνάγω', transliteration: 'synagō', ghtGloss: 'lead-together / gather', englishTranslations: 'gather together, assemble', definition: 'Syn (together) + agō (lead): to bring together in one place.' },
  { code: 'G4864', original: 'συναγωγή', transliteration: 'synagōgē', ghtGloss: 'gathering-together / synagogue', englishTranslations: 'synagogue, assembly', definition: 'An assembly or meeting place of gathered people.' },
  { code: 'G4982', original: 'σῴζω', transliteration: 'sōzō', ghtGloss: 'save / rescue / make-whole', englishTranslations: 'save, heal, make whole, rescue', definition: 'To rescue from peril, deliver, or preserve safe and whole (Eph 2:8).' },
  { code: 'G4991', original: 'σωτηρία', transliteration: 'sōtēria', ghtGloss: 'salvation / deliverance', englishTranslations: 'salvation, deliverance, health', definition: 'Rescue, preservation, and eternal deliverance.' },
  { code: 'G4992', original: 'σωτήριος', transliteration: 'sōtērios', ghtGloss: 'bringing-salvation', englishTranslations: 'bringing salvation, saving', definition: 'Adjective describing salvation-bringing grace (Titus 2:11).' },
  { code: 'G5021', original: 'τάσσω', transliteration: 'tassō', ghtGloss: 'arrange / order / station', englishTranslations: 'ordain (KJV), appoint, arrange, devote', definition: 'Military/order verb: to arrange in order or take one’s station (Acts 13:48).' },
  { code: 'G5034', original: 'τάχος', transliteration: 'tachos', ghtGloss: 'swiftness / speed', englishTranslations: 'shortly, soon, quickly', definition: 'Swiftness or rapidity once events begin (Rev 1:1).' },
  { code: 'G5046', original: 'τέλειος', transliteration: 'teleios', ghtGloss: 'complete / mature / brought-to-end', englishTranslations: 'perfect, complete, mature', definition: 'Having reached its intended goal or completion (1 Cor 13:10).' },
  { code: 'G5055', original: 'τελέω', transliteration: 'teleō', ghtGloss: 'finish / bring-to-goal / pay', englishTranslations: 'finish, fulfill, accomplish, pay', definition: 'To bring a task or debt to complete fulfillment.' },
  { code: 'G5083', original: 'τηρέω', transliteration: 'tēreō', ghtGloss: 'guard / keep / observe', englishTranslations: 'keep, guard, watch, observe', definition: 'To watch over carefully or keep faithfully.' },
  { code: 'G5218', original: 'ὑπακοή', transliteration: 'hypakoē', ghtGloss: 'under-hearing / obedience', englishTranslations: 'obedience', definition: 'Hypo (under) + akoē (hearing): attentive compliance to command.' },
  { code: 'G5219', original: 'ὑπακούω', transliteration: 'hypakouō', ghtGloss: 'hear-under / obey', englishTranslations: 'obey, hearken, answer', definition: 'True Greek verb for obeying direct commands (distinct from peithō G3982).' },
  { code: 'G5226', original: 'ὑπείκω', transliteration: 'hypeikō', ghtGloss: 'yield-way-under / give-way', englishTranslations: 'submit (KJV/ESV/NASB in Heb 13:17), yield', definition: 'Occurs only in Heb 13:17: gracefully giving way rather than resisting godly counsel.' },
  { code: 'G5259', original: 'ὑπό', transliteration: 'hypo', ghtGloss: 'under / by [agency]', englishTranslations: 'by, under, of', definition: 'With accusative: "under"; with genitive: passive agency ("by").' },
  { code: 'G5287', original: 'ὑπόστασις', transliteration: 'hypostasis', ghtGloss: 'standing-under-foundation', englishTranslations: 'substance (KJV), assurance (ESV/NASB), confidence', definition: 'Hypo (under) + stasis (standing): solid foundation or title-deed reality (Heb 11:1).' },
  { code: 'G5426', original: 'φρονέω', transliteration: 'phroneō', ghtGloss: 'think-as-a-mindset / set-mind-on', englishTranslations: 'mind, think, have this attitude, set your mind', definition: 'Intentional disposition and orientation of the mind/will (Phil 2:5).' },
  { code: 'G5485', original: 'χάρις', transliteration: 'charis', ghtGloss: 'grace / unmerited-favor', englishTranslations: 'grace, favor, thanks, kindness', definition: 'Unmerited kindness, favor, and gracious empowerment of God (Eph 2:8).' },
  { code: 'G5486', original: 'χάρισμα', transliteration: 'charisma', ghtGloss: 'grace-effect / gracious-gift', englishTranslations: 'gift, spiritual gift, free gift', definition: 'Charis + -ma suffix: tangible effect or expression of God’s grace (1 Cor 12:9).' },
  { code: 'G5563', original: 'χωρίζω', transliteration: 'chōrizō', ghtGloss: 'put-apart / separate / depart', englishTranslations: 'depart, separate, leave', definition: 'To make space between, separate, or depart from (1 Cor 7:10).' },
  { code: 'G5620', original: 'ὥστε', transliteration: 'hōste', ghtGloss: 'so-that / consequently', englishTranslations: 'so that, therefore, consequently', definition: 'Conjunction introducing result or logical inference.' },
  // Hebrew Strong's numbers cited in Garth's essays
  { code: 'H781', original: 'אָרַשׂ', transliteration: 'aras', ghtGloss: 'betroth / engage', englishTranslations: 'betroth, engage', definition: 'To enter into a binding betrothal covenant.' },
  { code: 'H2860', original: 'חָתָן', transliteration: 'chathan', ghtGloss: 'bridegroom / son-in-law', englishTranslations: 'bridegroom, husband, son-in-law', definition: 'Relative by marriage, bridegroom.' },
  { code: 'H3068', original: 'יְהוָה', transliteration: 'YHWH (Yahweh)', ghtGloss: 'YHWH (the Self-Existent One)', englishTranslations: 'the LORD (KJV/ESV/NASB), Yahweh (WEB)', definition: 'Covenant personal name of the God of Israel.' },
  { code: 'H3618', original: 'כַּלָּה', transliteration: 'kallah', ghtGloss: 'bride / daughter-in-law', englishTranslations: 'bride, daughter-in-law', definition: 'Young married woman, bride.' },
  { code: 'H3722', original: 'כָּפַר', transliteration: 'kaphar', ghtGloss: 'cover / appease / atone', englishTranslations: 'make atonement, cover, reconcile, forgive', definition: 'To cover over or make atonement/expiation.' },
  { code: 'H3727', original: 'כַּפֹּרֶת', transliteration: 'kapporeth', ghtGloss: 'atonement-cover / mercy-seat', englishTranslations: 'mercy seat, atonement cover', definition: 'Golden lid of the Ark of the Covenant where blood was sprinkled.' },
  { code: 'H3748', original: 'כְּרִיתוּת', transliteration: 'kerithuth', ghtGloss: 'cutting-off / divorcement', englishTranslations: 'divorcement (KJV), divorce (ESV/NASB)', definition: 'Severing or certificate of divorce (Deut 24:1).' },
  { code: 'H3947', original: 'לָקַח', transliteration: 'laqach', ghtGloss: 'take / receive', englishTranslations: 'take, receive, fetch, bring', definition: 'To take, accept, or take a wife in marriage.' },
  { code: 'H5545', original: 'סָלַח', transliteration: 'salach', ghtGloss: 'pardon / forgive', englishTranslations: 'forgive, pardon', definition: 'Used exclusively of God forgiving sin.' },
  { code: 'H5975', original: 'עָמַד', transliteration: 'amad', ghtGloss: 'stand / stand-up / remain', englishTranslations: 'stand, remain, endure, appoint', definition: 'To take a stand, stay upright, or endure.' },
  { code: 'H6293', original: 'פָּגַע', transliteration: 'paga', ghtGloss: 'meet / fall-upon / intercede', englishTranslations: 'meet, fall upon, intercede, lay upon', definition: 'To encounter, strike upon, or entreat (Isa 53:6).' },
  { code: 'H7971', original: 'שָׁלַח', transliteration: 'shalach', ghtGloss: 'send / send-away / let-go', englishTranslations: 'send, send away, let go, put away', definition: 'To stretch out, dispatch, or send away.' },
  // Complete coverage of all remaining Strong's Greek & Hebrew codes cited in Garth's 101 essays
  { code: 'G967', original: 'Βηθφαγή', transliteration: 'Bēthphagē', ghtGloss: 'Bethphage (house of unripe figs)', englishTranslations: 'Bethphage', definition: 'Village on the Mount of Olives near Jerusalem (Matt 21:1).' },
  { code: 'G969', original: 'Βηθεσδά', transliteration: 'Bēthesda', ghtGloss: 'Bethesda (house of mercy)', englishTranslations: 'Bethesda', definition: 'Pool with five porticoes near the Sheep Gate in Jerusalem (John 5:2).' },
  { code: 'G1123', original: 'γραπτός', transliteration: 'graptos', ghtGloss: 'written / inscribed', englishTranslations: 'written (KJV/ESV/NASB)', definition: 'Verbal adjective from graphō: inscribed or written upon (Rom 2:15).' },
  { code: 'G1486', original: 'ἔθω', transliteration: 'ethō', ghtGloss: 'be-accustomed / be-wont', englishTranslations: 'be custom, be wont, as his custom was', definition: 'Primary verb used in perfect tense (eiōtha) for an established habit or custom.' },
  { code: 'G1500', original: 'εἰκῇ', transliteration: 'eikē', ghtGloss: 'vainly / without-cause / idly', englishTranslations: 'in vain, without a cause, idly', definition: 'Adverb meaning casually, without proper reason, or to no purpose.' },
  { code: 'G1502', original: 'εἴκω', transliteration: 'eikō', ghtGloss: 'yield / give-way', englishTranslations: 'give place, yield, submit (Gal 2:5)', definition: 'Root verb behind hypeikō (G5226): to yield or give way under pressure.' },
  { code: 'G1503', original: 'εἴκω', transliteration: 'eikō', ghtGloss: 'be-like / resemble', englishTranslations: 'be like, resemble (Jas 1:6, 23)', definition: 'To resemble, simulate, or be like in appearance or pattern.' },
  { code: 'G1538', original: 'ἕκαστος', transliteration: 'hekastos', ghtGloss: 'each / every-one', englishTranslations: 'every man, each, every one', definition: 'Distributive pronoun referring to each individual separately.' },
  { code: 'G1547', original: 'ἐκγαμίζω', transliteration: 'ekgamizō', ghtGloss: 'give-out-in-marriage', englishTranslations: 'give in marriage (KJV/ESV/NASB)', definition: 'Ek (out) + gamizō (marry): to give a daughter out in marriage.' },
  { code: 'G1548', original: 'ἐκγαμίσκω', transliteration: 'ekgamiskō', ghtGloss: 'give-out-in-marriage', englishTranslations: 'give in marriage (Luke 20:34–35)', definition: 'Alternate verbal form of G1547 meaning to give out in marriage.' },
  { code: 'G1783', original: 'ἔντευξις', transliteration: 'enteuxis', ghtGloss: 'falling-in-with / petition / intercession', englishTranslations: 'intercession (KJV/ESV), prayer, petition (1 Tim 2:1; 4:5)', definition: 'Noun form of entynchanō: an approach, meeting, or earnest petition to God.' },
  { code: 'G1821', original: 'ἐξαποστέλλω', transliteration: 'exapostellō', ghtGloss: 'send-off-out / dispatch', englishTranslations: 'send forth, send away, send out', definition: 'Ek (out) + apostellō (send off): to dispatch forth on a mission.' },
  { code: 'G1825', original: 'ἐξεγείρω', transliteration: 'exegeirō', ghtGloss: 'rouse-out / raise-up', englishTranslations: 'raise up (Rom 9:17; 1 Cor 6:14)', definition: 'Ek (out) + egeirō (rouse): to awaken completely or raise up into place.' },
  { code: 'G1859', original: 'ἑορτή', transliteration: 'heortē', ghtGloss: 'feast / festival', englishTranslations: 'feast, festival, holy day', definition: 'A recurring sacred festival or appointed feast day.' },
  { code: 'G1906', original: 'ἐπερώτημα', transliteration: 'eperōtēma', ghtGloss: 'upon-inquiry / appeal / pledge', englishTranslations: 'answer (KJV), appeal (ESV/NASB), pledge (NIV) in 1 Pet 3:21', definition: 'Epi (upon) + erōtaō (ask): an earnest inquiry, request, or appeal toward God.' },
  { code: 'G1918', original: 'ἐπιγαμβρεύω', transliteration: 'epigambreuw / epigambreuo', ghtGloss: 'marry-upon-as-kinsman', englishTranslations: 'marry (his brother’s wife) in Matt 22:24', definition: 'Used once in NT (Matt 22:24) for levirate marriage to a deceased brother’s widow.' },
  { code: 'G1923', original: 'ἐπιγραφή', transliteration: 'epigraphē', ghtGloss: 'upon-writing / inscription', englishTranslations: 'superscription (KJV), inscription (ESV/NASB)', definition: 'Epi (upon) + graphē (writing): a title or inscription engraved upon a coin or plaque.' },
  { code: 'G1924', original: 'ἐπιγράφω', transliteration: 'epigraphō', ghtGloss: 'write-upon / inscribe', englishTranslations: 'write over, inscribe, write upon', definition: 'Epi (upon) + graphō (write): to inscribe letters on a surface or heart.' },
  { code: 'G1963', original: 'ἐπίνοια', transliteration: 'epinoia', ghtGloss: 'upon-mind / intent / thought', englishTranslations: 'thought (KJV), intent (ESV), intention (NASB) in Acts 8:22', definition: 'Epi (upon) + nous (mind): a formed intention, design, or thought of the heart.' },
  { code: 'G2076', original: 'ἐστί', transliteration: 'esti', ghtGloss: 'is / is-being', englishTranslations: 'is, be, are', definition: 'Third-person singular present indicative of eimi (G1510): "he/she/it is".' },
  { code: 'G2201', original: 'ζεῦγος', transliteration: 'zeugos', ghtGloss: 'yoke / pair', englishTranslations: 'pair, yoke (Luke 2:24; 14:19)', definition: 'A joined pair of animals or birds (e.g., a pair of turtledoves, five yoke of oxen).' },
  { code: 'G2218', original: 'ζυγός', transliteration: 'zygos', ghtGloss: 'yoke / balance-scale', englishTranslations: 'yoke, pair of balances / scales', definition: 'A wooden coupling bar uniting two animals, or the beam of a weighing scale.' },
  { code: 'G2245', original: 'ἡλίκος', transliteration: 'hēlikos', ghtGloss: 'how-great / how-large', englishTranslations: 'how great, how large (Col 2:1; Jas 3:5)', definition: 'Relative adjective expressing magnitude, size, or stature.' },
  { code: 'G2258', original: 'ἦν', transliteration: 'ēn', ghtGloss: 'was / was-being', englishTranslations: 'was, were (John 1:1)', definition: 'Imperfect indicative of eimi (G1510): continuous past existence ("was being").' },
  { code: 'G2373', original: 'θυμόω', transliteration: 'thymoō', ghtGloss: 'be-furious / enraged', englishTranslations: 'be exceeding wroth (KJV), become furious (ESV), become enraged (NASB)', definition: 'From thymos (G2372): to be stirred to fierce, boiling anger (Matt 2:16).' },
  { code: 'G2428', original: 'ἱκετηρία', transliteration: 'hiketēria', ghtGloss: 'supplication / earnest-entreaty', englishTranslations: 'supplications (KJV/ESV/NASB in Heb 5:7)', definition: 'Occurs once in NT (Heb 5:7): an urgent olive-branch plea or humble entreaty.' },
  { code: 'G2431', original: 'ἱλαρός', transliteration: 'hilaros', ghtGloss: 'cheerful / ready-hearted', englishTranslations: 'cheerful (KJV/ESV/NASB in 2 Cor 9:7)', definition: 'Cheerful, joyous, prompt to give ("God loves a cheerful giver").' },
  { code: 'G2432', original: 'ἱλαρότης', transliteration: 'hilarotēs', ghtGloss: 'cheerfulness / gladness', englishTranslations: 'cheerfulness (KJV/ESV/NASB in Rom 12:8)', definition: 'Gladness and willing joy in showing mercy.' },
  { code: 'G2436', original: 'ἵλεως', transliteration: 'hileōs', ghtGloss: 'propitious / merciful / gracious', englishTranslations: 'be merciful (Heb 8:12), far be it (Matt 16:22)', definition: 'Graciously disposed, propitious, showing covenant mercy.' },
  { code: 'G2952', original: 'κυνάριον', transliteration: 'kynarion', ghtGloss: 'little-dog / house-puppy', englishTranslations: 'dog, little dog (Matt 15:26; Mark 7:27)', definition: 'Diminutive of kyōn (G2965): a small household pet dog, not a wild street hound.' },
  { code: 'G2960', original: 'κυριακός', transliteration: 'kyriakos', ghtGloss: 'belonging-to-the-Lord / Lord’s', englishTranslations: 'the Lord’s (1 Cor 11:20; Rev 1:10)', definition: 'Adjective from kyrios (G2962): pertaining to or belonging to the Lord.' },
  { code: 'G2965', original: 'κύων', transliteration: 'kyōn', ghtGloss: 'dog / hound', englishTranslations: 'dog (Matt 7:6; Phil 3:2; Rev 22:15)', definition: 'General word for a dog, often a scavenging street dog in ancient Near Eastern idiom.' },
  { code: 'G2999', original: 'λατρεία', transliteration: 'latreia', ghtGloss: 'sacred-service / worship-service', englishTranslations: 'service (KJV), worship (ESV/NASB in Rom 12:1)', definition: 'Dedicated priestly or life-long service offered to God (distinct from proskyneō G4352).' },
  { code: 'G3007', original: 'λείπω', transliteration: 'leipō', ghtGloss: 'leave / lack / fall-short', englishTranslations: 'lack, be wanting, be destitute', definition: 'To leave behind, fall short, or be lacking in something needed.' },
  { code: 'G3009', original: 'λειτουργία', transliteration: 'leitourgia', ghtGloss: 'public-ministry / priestly-service', englishTranslations: 'ministration, service, priestly service', definition: 'Public or sacred service performed on behalf of the people (root of "liturgy").' },
  { code: 'G3303', original: 'μέν', transliteration: 'men', ghtGloss: 'indeed / on-the-one-hand', englishTranslations: 'indeed, truly, on the one hand', definition: 'Correlative particle typically paired with de (G1161) to contrast two clauses.' },
  { code: 'G3313', original: 'μέρος', transliteration: 'meros', ghtGloss: 'part / portion / share', englishTranslations: 'part, portion, piece, region', definition: 'A distinct division, share, or allotted portion of a whole.' },
  { code: 'G3423', original: 'μνηστεύω', transliteration: 'mnēsteuō', ghtGloss: 'betroth / espouse', englishTranslations: 'espouse (KJV), betroth (ESV/NASB)', definition: 'To formally pledge or betroth in marriage (Matt 1:18; Luke 1:27; 2:5).' },
  { code: 'G3506', original: 'νεύω', transliteration: 'neuō', ghtGloss: 'nod / beckon / motion', englishTranslations: 'beckon (KJV), motion (ESV), nod (NASB)', definition: 'To give a silent signal by nodding the head or gesturing (John 13:24; Acts 24:10).' },
  { code: 'G3540', original: 'νόημα', transliteration: 'noēma', ghtGloss: 'mind-product / thought / scheme', englishTranslations: 'thought, mind, device, design (2 Cor 2:11; 10:5)', definition: 'From noeō (G3539): a mental perception, deliberate thought, or strategic scheme.' },
  { code: 'G3565', original: 'νύμφη', transliteration: 'nymphē', ghtGloss: 'bride / daughter-in-law', englishTranslations: 'bride, daughter-in-law', definition: 'A newly betrothed or married young woman, or a son’s wife.' },
  { code: 'G3566', original: 'νυμφίος', transliteration: 'nymphios', ghtGloss: 'bridegroom', englishTranslations: 'bridegroom', definition: 'The groom in a wedding covenant.' },
  { code: 'G3674', original: 'ὁμοῦ', transliteration: 'homou', ghtGloss: 'together / at-the-same-place', englishTranslations: 'together (John 4:36; 20:4; 21:2; Acts 2:1)', definition: 'Adverb denoting being united in the same place or at the same time.' },
  { code: 'G3710', original: 'ὀργίζω', transliteration: 'orgizō', ghtGloss: 'be-provoked-to-wrath / be-angry', englishTranslations: 'be angry, be wroth (Eph 4:26)', definition: 'From orgē (G3709): to become angry or provoked to settled indignation.' },
  { code: 'G3711', original: 'ὀργίλος', transliteration: 'orgilos', ghtGloss: 'inclined-to-wrath / quick-tempered', englishTranslations: 'soon angry (KJV), quick-tempered (ESV/NASB in Titus 1:7)', definition: 'Prone to outbursts of anger; disqualifying trait for an overseer (Titus 1:7).' },
  { code: 'G3745', original: 'ὅσος', transliteration: 'hosos', ghtGloss: 'as-much-as / as-many-as', englishTranslations: 'as many as, whatsoever, how great', definition: 'Correlative pronoun indicating quantity, extent, or degree.' },
  { code: 'G3752', original: 'ὅταν', transliteration: 'hotan', ghtGloss: 'whenever / whensoever', englishTranslations: 'when, whenever, as long as', definition: 'Hote + an: conditional temporal conjunction ("at whatever time").' },
  { code: 'G3753', original: 'ὅτε', transliteration: 'hote', ghtGloss: 'when / at-the-time-that', englishTranslations: 'when, while, after that', definition: 'Definite temporal conjunction pointing to a specific time.' },
  { code: 'G3844', original: 'παρά', transliteration: 'para', ghtGloss: 'alongside / beside / from', englishTranslations: 'beside, near, from, with, contrary to', definition: 'Preposition meaning beside/alongside; nuance shifts with genitive, dative, or accusative.' },
  { code: 'G4012', original: 'περί', transliteration: 'peri', ghtGloss: 'around / concerning / about', englishTranslations: 'about, concerning, for, around', definition: 'With genitive: "concerning/about"; with accusative: spatial "around".' },
  { code: 'G4080', original: 'πηλίκος', transliteration: 'pēlikos', ghtGloss: 'how-large / how-great', englishTranslations: 'how large (Gal 6:11), how great (Heb 7:4)', definition: 'Interrogative/exclamatory adjective of size or stature ("with how large letters").' },
  { code: 'G4157', original: 'πνοή', transliteration: 'pnoē', ghtGloss: 'breath / blowing / wind', englishTranslations: 'wind (Acts 2:2), breath (Acts 17:25)', definition: 'From pneō: a breeze, rushing wind, or life-breath.' },
  { code: 'G4167', original: 'ποίμνη', transliteration: 'poimnē', ghtGloss: 'flock', englishTranslations: 'flock (Matt 26:31; Luke 2:8; John 10:16; 1 Cor 9:7)', definition: 'A flock of sheep tended by a shepherd (poimēn G4166).' },
  { code: 'G4168', original: 'ποίμνιον', transliteration: 'poimnion', ghtGloss: 'little-flock', englishTranslations: 'flock, little flock (Luke 12:32; Acts 20:28; 1 Pet 5:2)', definition: 'Affectionate diminutive of poimnē: a flock of believers.' },
  { code: 'G4205', original: 'πόρνος', transliteration: 'pornos', ghtGloss: 'sexually-immoral-person / fornicator', englishTranslations: 'fornicator, whoremonger (KJV), sexually immoral (ESV/NASB)', definition: 'Masculine noun cognate with porneia (G4202): one who practices sexual immorality.' },
  { code: 'G4225', original: 'πού', transliteration: 'pou', ghtGloss: 'somewhere / approximately', englishTranslations: 'somewhere, in a certain place, about (Heb 2:6; 4:4)', definition: 'Indefinite enclitic adverb meaning "somewhere" or "roughly".' },
  { code: 'G4270', original: 'προγράφω', transliteration: 'prographō', ghtGloss: 'write-beforehand / placard-publicly', englishTranslations: 'write aforetime, publicly portray (Gal 3:1), designate beforehand (Jude 4)', definition: 'Pro (before/publicly) + graphō (write): to write previously or post publicly.' },
  { code: 'G4566', original: 'Σατάν', transliteration: 'Satan', ghtGloss: 'Satan (Adversary)', englishTranslations: 'Satan (2 Cor 12:7)', definition: 'Indeclinable Hebrew-origin form of Satanas (G4567): "the Adversary".' },
  { code: 'G4762', original: 'στρέφω', transliteration: 'strephō', ghtGloss: 'turn / turn-around', englishTranslations: 'turn, turn back, be converted (Matt 18:3)', definition: 'Primary verb meaning to twist, turn about, or reverse direction.' },
  { code: 'G4867', original: 'συναθροίζω', transliteration: 'synathroizō', ghtGloss: 'gather-together / assemble', englishTranslations: 'gather together, call together (Luke 24:33; Acts 12:12; 19:25)', definition: 'Syn (together) + athroizō (collect): to crowd or assemble together in one place.' },
  { code: 'G4905', original: 'συνέρχομαι', transliteration: 'synerchomai', ghtGloss: 'come-together / assemble', englishTranslations: 'come together, assemble, accompany', definition: 'Syn (together) + erchomai (come): to convene, assemble, or come together in marriage.' },
  { code: 'G5028', original: 'τάφος', transliteration: 'taphos', ghtGloss: 'tomb / grave / sepulchre', englishTranslations: 'sepulchre (KJV), tomb, grave (ESV/NASB)', definition: 'A burial place, grave, or rock-cut tomb.' },
  { code: 'G5082', original: 'τηλικοῦτος', transliteration: 'tēlikoutos', ghtGloss: 'so-great / so-vast', englishTranslations: 'so great (2 Cor 1:10; Heb 2:3; Jas 3:4; Rev 16:18)', definition: 'Demonstrative adjective emphasizing extraordinary size, magnitude, or importance.' },
  { code: 'G5220', original: 'ὕπανδρος', transliteration: 'hypandros', ghtGloss: 'under-a-man / married-woman', englishTranslations: 'woman which hath an husband (KJV), married woman (ESV/NASB in Rom 7:2)', definition: 'Hypo (under, G5259) + anēr (man/husband, G435): bound by law to a living husband (Rom 7:2).' },
  { code: 'G5342', original: 'φέρω', transliteration: 'pherō', ghtGloss: 'bear / carry / bring', englishTranslations: 'bring, bear, carry, endure, be moved (2 Pet 1:21)', definition: 'Primary verb: to carry, sustain, bear fruit, or be carried along by the Spirit.' },
  { code: 'G5356', original: 'φθορά', transliteration: 'phthora', ghtGloss: 'corruption / decay / ruin', englishTranslations: 'corruption, decay, destruction (Rom 8:21; 1 Cor 15:42)', definition: 'Moral or physical deterioration, perishability, and ruin.' },
  { code: 'G5358', original: 'φιλάγαθος', transliteration: 'philagathos', ghtGloss: 'lover-of-good', englishTranslations: 'lover of good men (KJV), lover of good (ESV/NASB in Titus 1:8)', definition: 'Philos (loving) + agathos (good): affectionate toward what is good and virtuous.' },
  { code: 'G5370', original: 'φίλημα', transliteration: 'philēma', ghtGloss: 'kiss / token-of-affection', englishTranslations: 'kiss, holy kiss', definition: 'From phileō (G5368): an outward kiss of greeting or friendly affection.' },
  { code: 'G5391', original: 'φιλόφρων', transliteration: 'philophrōn', ghtGloss: 'friendly-minded / courteous', englishTranslations: 'courteous (KJV), tenderhearted / humble-minded (1 Pet 3:8)', definition: 'Philos (friendly) + phrēn (mind): kind, gracious, and hospitable in attitude.' },
  { code: 'G5495', original: 'χείρ', transliteration: 'cheir', ghtGloss: 'hand', englishTranslations: 'hand', definition: 'Literal hand, or metaphorically power, agency, and workmanship.' },
  { code: 'G5498', original: 'χειρόγραφον', transliteration: 'cheirographon', ghtGloss: 'hand-written-bond / certificate-of-debt', englishTranslations: 'handwriting of ordinances (KJV), record of debt (ESV), certificate of debt (NASB in Col 2:14)', definition: 'Cheir (hand, G5495) + graphō (write, G1125): a handwritten IOU or legal debt document.' },
  { code: 'G5561', original: 'χώρα', transliteration: 'chōra', ghtGloss: 'region / country / countryside', englishTranslations: 'country, region, land, fields', definition: 'An open territory, province, or rural district.' },
  { code: 'G5562', original: 'χωρέω', transliteration: 'chōreō', ghtGloss: 'make-room / contain / receive', englishTranslations: 'receive, contain, have room for, make room (Matt 19:11; John 21:25)', definition: 'To make space for, have capacity to hold, or grasp mentally.' },
  { code: 'H3462', original: 'יָשֵׁן', transliteration: 'yashen', ghtGloss: 'sleep / grow-old', englishTranslations: 'sleep, be asleep, grow old (1 Sam 26:7; Dan 12:2)', definition: 'Verb/adjective meaning to fall asleep or be in deep slumber.' },
];

export const STRONGS_LEXICON_MAP: Record<string, StrongsLexiconEntry> = Object.fromEntries(
  RAW_LEXICON.map((entry) => [
    entry.code.toUpperCase(),
    {
      ...entry,
      code: entry.code.toUpperCase(),
      language: entry.code.toUpperCase().startsWith('H') ? 'Hebrew' : 'Greek',
    },
  ]),
);

export const ALL_STRONGS_ENTRIES: StrongsLexiconEntry[] = Object.values(STRONGS_LEXICON_MAP);

// Lazy-loaded full public-domain Strong's Greek Dictionary (all 5,523 Greek entries from /ght/strongs-greek.json)
// Format: { "G26": [lemma, translit, kjvDef, strongsDef] }
type CompactStrongsRecord = Record<string, [string, string, string, string]>;

let FULL_GREEK_DICT: CompactStrongsRecord | null = null;
let FULL_GREEK_DICT_PROMISE: Promise<void> | null = null;
const DERIVED_STRONGS_CACHE = new Map<string, StrongsLexiconEntry>();

export function isFullStrongsDictionaryLoaded(): boolean {
  return FULL_GREEK_DICT !== null;
}

export async function loadFullStrongsGreekDictionary(): Promise<void> {
  if (FULL_GREEK_DICT) return;
  if (FULL_GREEK_DICT_PROMISE) return FULL_GREEK_DICT_PROMISE;

  FULL_GREEK_DICT_PROMISE = fetch(assetUrl('/ght/strongs-greek.json'), {
    headers: { Accept: 'application/json' },
  })
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json() as Promise<CompactStrongsRecord>;
    })
    .then((data) => {
      FULL_GREEK_DICT = data;
    })
    .catch(() => {
      FULL_GREEK_DICT_PROMISE = null;
    });

  return FULL_GREEK_DICT_PROMISE;
}

function buildEntryFromFullDict(code: string): StrongsLexiconEntry | null {
  if (!FULL_GREEK_DICT) return null;
  const cached = DERIVED_STRONGS_CACHE.get(code);
  if (cached) return cached;
  const tuple = FULL_GREEK_DICT[code];
  if (!tuple) return null;
  const [lemma, translit, kjvDef, strongsDef] = tuple;
  const primaryGloss =
    kjvDef
      .replace(/\([^)]*\)/g, '')
      .split(/[,;]/)[0]
      ?.replace(/^to\s+/i, '')
      .trim() ||
    strongsDef
      .replace(/\([^)]*\)/g, '')
      .split(/[,;]/)[0]
      ?.trim() ||
    translit ||
    code;

  const entry: StrongsLexiconEntry = {
    code,
    original: lemma || code,
    transliteration: translit || '',
    ghtGloss: primaryGloss,
    englishTranslations: kjvDef || strongsDef || primaryGloss,
    definition: strongsDef || kjvDef || 'Strong’s Greek Concordance entry.',
    language: 'Greek',
  };
  DERIVED_STRONGS_CACHE.set(code, entry);
  return entry;
}

/**
 * Normalize inputs like "G4102", "g4102", "4102", "Strong's G4102" and look up the entry.
 * Always prioritizes Garth's 316 curated entries, then falls back seamlessly to the full 5,523-entry Strong's Greek dictionary.
 */
export function lookupStrongsCode(rawInput: string): StrongsLexiconEntry | null {
  const cleaned = rawInput.trim().toUpperCase().replace(/^STRONG'?S?\s*/i, '');
  if (!cleaned) return null;

  if (STRONGS_LEXICON_MAP[cleaned]) return STRONGS_LEXICON_MAP[cleaned];

  if (/^\d{1,4}$/.test(cleaned)) {
    const num = parseInt(cleaned, 10);
    const asGreek = `G${num}`;
    if (STRONGS_LEXICON_MAP[asGreek]) return STRONGS_LEXICON_MAP[asGreek];
    const fromFull = buildEntryFromFullDict(asGreek);
    if (fromFull) return fromFull;
    const asHebrew = `H${num}`;
    if (STRONGS_LEXICON_MAP[asHebrew]) return STRONGS_LEXICON_MAP[asHebrew];
    return null;
  }

  const normalizedPrefix = cleaned.replace(/^([GH])0+(\d+)$/, '$1$2');
  if (STRONGS_LEXICON_MAP[normalizedPrefix]) return STRONGS_LEXICON_MAP[normalizedPrefix];
  if (normalizedPrefix.startsWith('G')) {
    return buildEntryFromFullDict(normalizedPrefix);
  }
  return null;
}

/**
 * Return a concise 1-2 word English gloss for compact interlinear tiles.
 */
export function getCompactGlossForStrongs(code: string): { gloss: string; regEng: string } {
  const entry = lookupStrongsCode(code);
  if (!entry) return { gloss: '', regEng: '' };
  const gloss = entry.ghtGloss.split('/')[0].trim();
  const regEng = entry.englishTranslations
    .replace(/\([^)]*\)/g, '')
    .split(/[,;]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 2)
    .join(', ');
  return { gloss, regEng };
}

/**
 * Return a safe BibleHub lexicon URL for any Strong's number (even numbers outside our built-in table).
 */
export function getStrongsExternalUrl(code: string): string {
  const upper = code.trim().toUpperCase();
  const m = upper.match(/^([GH])(\d{1,4})$/);
  if (!m) return 'https://biblehub.com/strongs.htm';
  const num = parseInt(m[2], 10);
  const max = m[1] === 'H' ? 8674 : 5624;
  if (!Number.isFinite(num) || num < 1 || num > max) {
    return 'https://biblehub.com/strongs.htm';
  }
  return m[1] === 'H'
    ? `https://biblehub.com/hebrew/${num}.htm`
    : `https://biblehub.com/greek/${num}.htm`;
}
