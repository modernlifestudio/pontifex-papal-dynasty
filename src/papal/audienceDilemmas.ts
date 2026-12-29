// Pontifex 1.2.0 Daily Audience dilemmas. Each day every player receives the same dilemma.
// Historical settings are described carefully; the Pope who hears each audience is always invented.
// Choices are scored for pastoral wisdom, fidelity and prudence. British English is the source text.

export interface AudienceChoice {
  label: string;
  /** 0-100. The most prudent, faithful and charitable choice scores highest. */
  score: number;
  outcome: string;
}

export interface AudienceDilemma {
  id: string;
  era: string;
  title: string;
  text: string;
  choices: [AudienceChoice, AudienceChoice, AudienceChoice];
}

const C = (label: string, score: number, outcome: string): AudienceChoice => ({ label, score, outcome });
const D = (id: string, era: string, title: string, text: string, choices: [AudienceChoice, AudienceChoice, AudienceChoice]): AudienceDilemma => ({ id, era, title, text, choices });

export const AUDIENCE_DILEMMAS: AudienceDilemma[] = [
  D('hungry-pilgrims', 'Rome, early Church', 'Bread for the Pilgrims', 'Pilgrims who have walked for weeks arrive hungry at the doors of the Lateran. The granary is modest, and winter is near.', [
    C('Share the Church’s stores and ask the wealthy to give', 100, 'The pilgrims are fed, and many Romans follow the example of generosity.'),
    C('Give a little, keeping most of the grain for the clergy', 55, 'Some are fed, but the needy notice who was served first.'),
    C('Send them to buy food in the market', 20, 'Many have no money. They leave hungry and unheard.'),
  ]),
  D('widow-plea', 'Rome', 'A Widow’s Plea', 'A widow asks for help after her landlord threatens to turn her family into the street. She asks only to be heard.', [
    C('Hear her fully, then arrange help and speak for her', 100, 'Her family keeps its home, and she knows the Church listened.'),
    C('Give her a small gift and end the audience quickly', 50, 'The gift helps for a day, but the threat remains.'),
    C('Tell her the courts alone can settle it', 25, 'She leaves with nowhere to turn.'),
  ]),
  D('divided-parish', 'A parish in dispute', 'Two Choirs, One Parish', 'Two choirs in one parish refuse to sing together after a quarrel about music. The parish priest asks for guidance.', [
    C('Invite both choirs to pray, then agree a fair rota', 100, 'The quarrel cools, and the parish sings again at one Mass.'),
    C('Order one choir to stop singing', 45, 'The order is obeyed, but resentment remains.'),
    C('Leave the priest to settle it alone', 30, 'The quarrel continues through the season.'),
  ]),
  D('new-bishop', 'A distant diocese', 'A New Shepherd', 'A diocese has waited a year for a bishop. The clergy propose a holy pastor; a powerful family proposes its own son.', [
    C('Choose the pastor known for prayer and care of the poor', 100, 'The diocese receives a shepherd who serves rather than rules.'),
    C('Choose the family’s son to keep the peace', 35, 'Peace is bought, but the clergy lose heart.'),
    C('Delay the appointment for another year', 40, 'The diocese waits, and its needs grow.'),
  ]),
  D('sacred-art', 'A cathedral chapter', 'Images in the Cathedral', 'The chapter asks whether new paintings of the saints may be placed in the cathedral. Some fear distraction; others hope the images will teach.', [
    C('Allow images that teach the faith and honour the saints', 100, 'The paintings help the faithful pray and learn the stories of the saints.'),
    C('Ban all new images to avoid any risk', 40, 'Caution prevails, but a help to prayer is lost.'),
    C('Allow any image, however unsuitable', 30, 'Some images confuse more than they teach.'),
  ]),
  D('prisoners', 'A city prison', 'Visiting the Imprisoned', 'A chaplain asks permission to visit prisoners more often and to bring them the sacraments. The governor is reluctant.', [
    C('Support the chaplain and ask the governor to allow regular visits', 100, 'Prisoners receive the sacraments and the comfort of being remembered.'),
    C('Allow visits only on great feast days', 55, 'Some comfort is given, but long months pass in between.'),
    C('Decline, to avoid offending the governor', 20, 'The prisoners remain without pastoral care.'),
  ]),
  D('famine-relief', 'A farming region', 'After the Failed Harvest', 'The harvest has failed. Villages ask the Church to open its stores, while officials ask the Church to wait.', [
    C('Open the stores now and organise fair distribution', 100, 'Families survive the winter, and the relief is shared justly.'),
    C('Wait until officials finish their inquiry', 40, 'Help arrives late, after some families have suffered greatly.'),
    C('Sell the grain to raise funds for later', 15, 'The hungry cannot buy it, and trust is damaged.'),
  ]),
  D('young-catechist', 'A mission school', 'The Young Catechist', 'A young catechist teaches children with great care but has little formal training. The school asks whether she may continue.', [
    C('Let her continue and provide a teacher to guide her', 100, 'The children keep a gifted catechist, and she grows in knowledge.'),
    C('Remove her until she completes formal study', 40, 'The children lose their teacher for a long time.'),
    C('Leave her without guidance or support', 35, 'She does her best, but mistakes go uncorrected.'),
  ]),
  D('peace-envoys', 'Two neighbouring realms', 'Envoys Seeking Peace', 'Envoys from two realms at war ask the Pope to help them speak. Both sides distrust each other.', [
    C('Offer a neutral place and ask both sides to seek a just peace', 100, 'Talks begin, and the hope of peace is kept alive.'),
    C('Publicly blame one side before hearing both', 20, 'The accused side withdraws, and the war continues.'),
    C('Refuse to become involved', 35, 'The envoys leave without a path to peace.'),
  ]),
  D('liturgy-books', 'A monastery scriptorium', 'Copying the Sacred Books', 'Monks ask for funds to copy the Scriptures and liturgical books for poor parishes that have none.', [
    C('Fund the copying and send the books to parishes in need', 100, 'Poor parishes receive the Scriptures and can celebrate the liturgy fully.'),
    C('Fund only books for the monastery itself', 45, 'The monastery benefits, but the parishes still have none.'),
    C('Decline, saying oral teaching is enough', 25, 'The parishes remain without the written word.'),
  ]),
  D('refugee-families', 'A border town', 'Families Fleeing War', 'Families fleeing war reach a border town. The local church is full, and winter nights are cold.', [
    C('Open church buildings and ask parishes to shelter them', 100, 'The families find warmth, food and welcome.'),
    C('Offer shelter only to those who can pay', 15, 'Those most in need are left outside.'),
    C('Ask them to move on to another town', 30, 'They continue their journey without rest or help.'),
  ]),
  D('confession-seal', 'A diocesan court', 'A Question of Confidence', 'An official asks a priest to reveal what was said in confession about a crime. The priest refuses and asks for support.', [
    C('Uphold the seal of confession and seek justice by other lawful means', 100, 'The seal is protected, and justice is pursued without betraying the sacrament.'),
    C('Tell the priest to reveal what he heard', 0, 'The sacrament is betrayed, and the faithful can no longer confess freely.'),
    C('Avoid answering the priest', 35, 'The priest is left alone under pressure.'),
  ]),
  D('sunday-rest', 'A growing city', 'Work on the Lord’s Day', 'Workers ask that Sunday remain a day of rest and worship. Employers want the workshops open all week.', [
    C('Defend Sunday as a day for worship, rest and family', 100, 'Workers can worship and rest, and the dignity of their labour is respected.'),
    C('Allow Sunday work without limit', 25, 'Workshops prosper, but families and worship suffer.'),
    C('Leave the question entirely to the employers', 35, 'The workers’ plea goes unanswered.'),
  ]),
  D('seminary-poor', 'A seminary', 'Students Without Means', 'Gifted young men from poor families cannot pay seminary fees. The rector asks whether they may study.', [
    C('Provide bursaries so that poverty does not bar a vocation', 100, 'The students continue their formation, and the Church gains devoted priests.'),
    C('Admit only those who can pay', 20, 'Vocations are lost for lack of money.'),
    C('Admit them but give them no support', 45, 'They study, but hunger and debt weigh on them.'),
  ]),
  D('false-rumour', 'The Roman Curia', 'A Rumour in the Curia', 'A rumour accuses a faithful official of theft. No evidence has been shown, and the rumour is spreading.', [
    C('Investigate quietly and fairly before judging anyone', 100, 'The truth is established, and the official’s good name is protected if he is innocent.'),
    C('Dismiss the official to stop the gossip', 15, 'Gossip wins, and an innocent man may be ruined.'),
    C('Repeat the rumour in public to warn others', 10, 'The accusation spreads further without proof.'),
  ]),
  D('hospital-care', 'A city hospital', 'The Sick Poor', 'Nuns who care for the sick poor ask for medicine and blankets. The hospital is overcrowded.', [
    C('Send medicine and blankets and thank the nuns for their service', 100, 'The sick receive care, and the sisters can continue their work.'),
    C('Praise the nuns but send nothing', 35, 'Encouragement is welcome, but the sick still lack medicine.'),
    C('Close a ward to reduce costs', 15, 'Fewer patients can be cared for.'),
  ]),
  D('translation', 'A mission land', 'The Gospel in the People’s Tongue', 'Missionaries ask to translate the prayers of the Mass and the catechism into the local language, while keeping the Church’s teaching faithful.', [
    C('Approve faithful translations so the people can understand and pray', 100, 'The faithful hear the Gospel in their own language and receive it with joy.'),
    C('Forbid any translation', 25, 'Many cannot understand the prayers they hear.'),
    C('Allow translations without checking their fidelity', 40, 'Some translations spread, but errors creep in.'),
  ]),
  D('debt-relief', 'A indebted village', 'Debts After the Drought', 'Villagers owe heavy debts after a drought. Lenders demand payment at once. The parish priest asks for help.', [
    C('Seek fair terms, help the poorest and urge mercy from lenders', 100, 'Debts are eased, and families are not driven from their land.'),
    C('Tell the villagers to pay at once, whatever the cost', 20, 'Families lose their land and fall into deeper poverty.'),
    C('Ignore the matter as a civil dispute', 30, 'The villagers receive no help from the Church.'),
  ]),
  D('ecumenical-visit', 'An ecumenical meeting', 'Guests from Another Church', 'Leaders of another Christian church ask to pray with Catholic bishops for peace and to discuss what Christians share.', [
    C('Welcome them, pray for unity and speak the truth in charity', 100, 'The meeting builds friendship and a clearer desire for Christian unity.'),
    C('Refuse to meet them', 25, 'An opportunity for charity and dialogue is lost.'),
    C('Agree to every proposal without discussion', 30, 'Courtesy is shown, but real differences are left unclear.'),
  ]),
  D('orphans', 'An orphanage', 'Children Without Parents', 'An orphanage asks for support. The children need food, schooling and a safe home.', [
    C('Support the orphanage and ensure the children are educated and loved', 100, 'The children are cared for and given a chance to grow.'),
    C('Send food only, with no thought for schooling', 50, 'The children eat, but their education is neglected.'),
    C('Decline because funds are limited', 20, 'The orphanage struggles on alone.'),
  ]),
  D('simony', 'A cathedral election', 'An Offer of Gold', 'A wealthy candidate offers gold to secure a church office. His supporters say such gifts are customary.', [
    C('Refuse the gold and appoint on holiness and fitness for office', 100, 'The office is filled without simony, and the Church’s integrity is upheld.'),
    C('Accept the gold for church repairs', 10, 'The office is bought, and scandal follows.'),
    C('Accept the gift but appoint someone else', 30, 'The gold is taken, and trust is still damaged.'),
  ]),
  D('married-poor', 'A parish', 'A Wedding for the Poor', 'A poor couple wish to marry in church but cannot afford the customary offerings. They ask if they may still be married.', [
    C('Celebrate their marriage freely, without requiring payment', 100, 'The couple are married in the Church, and no one is turned away for poverty.'),
    C('Ask them to wait until they can pay', 25, 'The couple are left waiting and ashamed.'),
    C('Offer a lesser ceremony outside the church', 35, 'They marry, but feel treated as lesser members of the parish.'),
  ]),
  D('science-academy', 'A papal academy', 'Scholars and the Heavens', 'Scholars ask to study the heavens and nature, promising to respect the faith. Some fear that study will unsettle believers.', [
    C('Encourage honest study of creation, in harmony with faith', 100, 'Learning advances, and the scholars remain respectful of the faith.'),
    C('Forbid the study altogether', 20, 'Inquiry stops, and scholars look elsewhere.'),
    C('Allow it only if the results are decided in advance', 30, 'Study continues, but honest inquiry is constrained.'),
  ]),
  D('persecuted-church', 'A distant land', 'Letters from a Persecuted Church', 'Catholics in a distant land write that they are punished for worship. They ask for prayer and support.', [
    C('Pray publicly for them and seek peaceful help for their freedom', 100, 'The persecuted know they are not forgotten, and others are moved to help.'),
    C('Send a private note but say nothing publicly', 50, 'Some comfort is given, but their plight remains hidden.'),
    C('Advise them to stop gathering for worship', 15, 'They feel abandoned in their suffering.'),
  ]),
  D('music-reform', 'A choir school', 'Sacred Music', 'The choir school asks whether sacred music should be taught carefully, so that it serves prayer rather than display.', [
    C('Teach sacred music that lifts the mind and heart to God', 100, 'The choir sings beautifully, and the music serves the liturgy.'),
    C('Ban music in worship', 20, 'The liturgy loses a treasured help to prayer.'),
    C('Prefer display and novelty over prayer', 30, 'The music impresses, but prayer is overshadowed.'),
  ]),
  D('migrants-parish', 'A port city', 'Newcomers in the Parish', 'Migrant families join a parish and ask for Mass and catechesis in a language they understand.', [
    C('Welcome them and provide pastoral care they can understand', 100, 'The newcomers find a home in the parish and grow in faith.'),
    C('Tell them to attend only if they learn the local language first', 30, 'Many stay away until they can understand.'),
    C('Set them apart and ignore their needs', 15, 'The parish becomes divided.'),
  ]),
  D('relics', 'A shrine', 'Care of the Relics', 'The guardians of a shrine ask how to honour relics of the saints without encouraging superstition or trade.', [
    C('Honour the relics with reverence and forbid their sale', 100, 'The saints are honoured, and pilgrims are protected from abuse.'),
    C('Sell fragments to fund the shrine', 5, 'Pilgrims are exploited, and reverence is lost.'),
    C('Remove the relics and forbid veneration', 35, 'A legitimate devotion is discouraged.'),
  ]),
  D('bishops-synod', 'A synod', 'Listening to the Bishops', 'Bishops gathered in synod disagree about pastoral priorities. They ask the Pope to guide the discussion.', [
    C('Listen to all, seek the truth together and guide with patience', 100, 'The bishops feel heard, and the synod reaches a clearer common mind.'),
    C('End the debate and impose a decision at once', 35, 'A decision is made, but many bishops feel unheard.'),
    C('Let the factions continue without guidance', 30, 'The disagreement hardens.'),
  ]),
  D('alms-accounts', 'The papal treasury', 'Accounts for the Alms', 'Donors ask whether the alms they give are recorded and used for the poor. Some officials dislike scrutiny.', [
    C('Keep clear accounts and report how the alms serve the poor', 100, 'Donors trust the Church, and the poor receive what was given for them.'),
    C('Refuse to show any accounts', 20, 'Suspicion grows among the faithful.'),
    C('Publish accounts but hide large expenses', 25, 'The partial report is later discovered and causes scandal.'),
  ]),
  D('elderly-priests', 'A diocese', 'Priests in Old Age', 'Elderly priests who have served for decades lack care and a place to live. Their bishop asks for help.', [
    C('Provide homes and care for priests in their old age', 100, 'The priests are cared for with gratitude for their service.'),
    C('Leave each priest to find his own support', 30, 'Some are cared for by relatives; others are not.'),
    C('Retire them without any provision', 10, 'Faithful servants are left in need.'),
  ]),
  D('children-catechism', 'A parish school', 'Teaching the Children', 'Parents ask for a clear catechism for their children, faithful to the Church and suited to their age.', [
    C('Provide a faithful catechism written clearly for children', 100, 'Children learn the faith with clarity and joy.'),
    C('Give children the same dense texts used by scholars', 35, 'Few children understand what they are taught.'),
    C('Leave religious teaching entirely to chance', 15, 'Many children grow up without knowing the faith.'),
  ]),
  D('war-wounded', 'A field hospital', 'The Wounded of Both Sides', 'Nurses ask whether wounded soldiers from both sides of a war may be treated in the Church’s hospital.', [
    C('Treat all the wounded, whichever side they fought for', 100, 'Mercy is shown to every wounded person, and the hospital becomes a sign of peace.'),
    C('Treat only soldiers from one side', 15, 'The hospital takes sides, and some wounded are refused.'),
    C('Close the hospital until the war ends', 20, 'The wounded of both sides are left without care.'),
  ]),
  D('jewish-neighbours', 'A medieval city', 'Protection for Jewish Neighbours', 'Jewish families in the city ask for protection after threats during Holy Week. Church teaching calls for their protection from violence.', [
    C('Condemn the threats and protect the Jewish families', 100, 'The families are protected, and violence is clearly rejected.'),
    C('Stay silent to avoid controversy', 20, 'The threats continue unchecked.'),
    C('Blame the families for the unrest', 0, 'Injustice is excused, and the violence grows.'),
  ]),
  D('muslim-envoys', 'A diplomatic audience', 'Envoys from a Muslim Court', 'Envoys from a Muslim court bring greetings and ask for peaceful trade and respect for pilgrims.', [
    C('Receive them courteously and seek peace, trade and safe pilgrimage', 100, 'Goodwill grows, and pilgrims can travel more safely.'),
    C('Refuse to receive them', 20, 'A chance for peace and safe pilgrimage is lost.'),
    C('Insult them in public', 0, 'The insult deepens hostility.'),
  ]),
  D('printing-press', 'The age of printing', 'The New Printing Press', 'Printers offer to print the Bible and catechisms widely. Some fear errors will spread quickly.', [
    C('Encourage printing, with careful review to guard accuracy', 100, 'The Scriptures and catechisms reach many people in reliable editions.'),
    C('Ban printing of religious books', 20, 'A great means of teaching the faith is refused.'),
    C('Allow printing with no review at all', 40, 'Books spread widely, but some contain serious errors.'),
  ]),
  D('indulgences-abuse', 'Before a council', 'Abuses in Preaching Indulgences', 'Reports say some preachers sell indulgences as if forgiveness could be bought. Bishops ask for action.', [
    C('Condemn the abuse and teach the Church’s true doctrine clearly', 100, 'The abuse is corrected, and the faithful hear sound teaching.'),
    C('Ignore the reports to avoid embarrassment', 15, 'The abuse continues and scandal grows.'),
    C('Defend the preachers because they raise money', 5, 'Money is gained, but the faith is gravely misrepresented.'),
  ]),
  D('council-reform', 'A reforming council', 'Reform of the Clergy', 'A council proposes better training for priests and stricter standards of life. Some clergy resist change.', [
    C('Support sound reform and better formation of priests', 100, 'Priests are better prepared, and the faithful are better served.'),
    C('Drop the reforms to avoid upsetting anyone', 25, 'Problems in formation remain.'),
    C('Punish critics harshly without hearing them', 20, 'Resistance hardens and reform is delayed.'),
  ]),
  D('mission-martyrs', 'A mission land', 'News of the Martyrs', 'News arrives that missionaries have been killed for the faith. Their companions ask whether the mission should continue.', [
    C('Pray for the martyrs, support their companions and continue the mission peacefully', 100, 'The mission continues with courage, and the martyrs are remembered with honour.'),
    C('Abandon the mission at once', 30, 'The local Christians are left without shepherds.'),
    C('Call for revenge against those responsible', 0, 'The Gospel of peace is contradicted.'),
  ]),
  D('slaves', 'A port', 'Captives for Sale', 'Merchants bring captives to be sold. Religious orders ask the Church to condemn the trade and ransom those they can.', [
    C('Condemn the enslavement of people and support efforts to free captives', 100, 'The trade is condemned, and some captives are freed.'),
    C('Tax the trade for church funds', 0, 'The Church profits from grave injustice.'),
    C('Say nothing, as the trade is common', 15, 'The captives remain in bondage without protest.'),
  ]),
  D('women-religious', 'A convent', 'The Sisters’ School', 'Sisters who teach girls ask for recognition and support. Some officials think their work is unimportant.', [
    C('Recognise and support the sisters’ teaching and care', 100, 'The sisters continue their work, and many girls receive an education.'),
    C('Close the school to save money', 15, 'The girls lose their teachers.'),
    C('Praise them but give no support', 45, 'The sisters persevere, but with great difficulty.'),
  ]),
  D('plague', 'A city in plague', 'When the Plague Came', 'Plague has entered the city. Priests ask whether they should stay to minister to the sick.', [
    C('Encourage priests to minister prudently and organise care for the sick', 100, 'The sick receive the sacraments and care, with sensible precautions.'),
    C('Order all clergy to flee the city', 10, 'The sick are left without priests.'),
    C('Forbid all care to avoid infection entirely', 15, 'Fear overcomes charity.'),
  ]),
  D('calendar', 'A question of feasts', 'The Calendar of Feasts', 'Bishops ask for clarity about the calendar of feasts, so that the whole Church can celebrate together.', [
    C('Seek a careful, accurate calendar agreed with learned advisers', 100, 'The feasts are celebrated with greater unity and accuracy.'),
    C('Let every diocese choose its own dates', 30, 'The same feast is kept on different days.'),
    C('Change the calendar hastily without study', 25, 'Errors cause confusion.'),
  ]),
  D('poor-relief-tax', 'A papal state', 'Taxing the Poor', 'Officials propose a new tax that would fall most heavily on the poor, to pay for palace works.', [
    C('Reject the tax on the poor and seek fairer ways to fund necessary works', 100, 'The poor are spared, and necessary works are funded more justly.'),
    C('Approve the tax as proposed', 10, 'The poor bear a burden they cannot carry.'),
    C('Approve it but promise relief later', 30, 'The promise is vague, and hardship begins at once.'),
  ]),
  D('hermit', 'A mountain hermitage', 'The Hermit’s Request', 'A hermit asks to live in prayer and solitude, while remaining obedient to the Church.', [
    C('Bless his vocation and keep him in communion with the Church', 100, 'The hermit prays in peace, united with the Church.'),
    C('Force him to leave solitude for parish work', 30, 'His vocation is disregarded.'),
    C('Ignore him and leave him without guidance', 35, 'He is left isolated from the Church’s care.'),
  ]),
  D('pilgrim-road', 'A pilgrim route', 'Safety on the Pilgrim Road', 'Pilgrims report robbery and danger on the road to a shrine. They ask for protection and places to rest.', [
    C('Support hospices and ask rulers to protect the pilgrims', 100, 'Pilgrims find shelter and safer roads.'),
    C('Tell pilgrims to travel at their own risk', 25, 'The dangers continue.'),
    C('Close the shrine to stop the complaints', 10, 'Pilgrimage is discouraged rather than protected.'),
  ]),
  D('doctrine-question', 'A school of theology', 'A Difficult Question', 'Theologians disagree about how to explain a doctrine. They ask the Pope to settle the dispute.', [
    C('Study the question carefully with theologians and teach with clarity', 100, 'The doctrine is explained faithfully, and the dispute is calmed.'),
    C('Condemn one side without reading its arguments', 15, 'The decision seems unjust, and the dispute continues.'),
    C('Declare that the doctrine does not matter', 5, 'Confusion spreads among the faithful.'),
  ]),
  D('workers-wages', 'An industrial city', 'A Just Wage', 'Factory workers ask the Church to speak for a just wage, enough to support their families.', [
    C('Defend the right to a just wage and the dignity of workers', 100, 'Workers hear the Church defend their dignity, and some employers listen.'),
    C('Side entirely with the owners against the workers', 10, 'The workers feel abandoned.'),
    C('Say the Church has nothing to say about work', 25, 'A question of justice goes unanswered.'),
  ]),
  D('environment', 'A rural diocese', 'Care for Creation', 'Farmers and bishops ask how the Church should speak about care for the land, water and the poor who depend on them.', [
    C('Teach care for creation as a gift entrusted to humanity, with concern for the poor', 100, 'The faithful are encouraged to care for creation and for those who depend on it.'),
    C('Say creation has no moral importance', 10, 'The land and the poor are neglected.'),
    C('Treat nature as divine and above the human person', 20, 'The teaching confuses creation with the Creator.'),
  ]),
  D('digital-rumour', 'The present day', 'A False Story Online', 'A false story about the Church spreads quickly online. Advisers ask how to respond.', [
    C('Correct it calmly with the truth, without attacking those who shared it', 100, 'The truth is made clear, and the response is measured.'),
    C('Ignore it completely', 40, 'The false story continues to spread.'),
    C('Respond with insults', 10, 'The quarrel grows, and the truth is lost in anger.'),
  ]),
  D('interfaith-aid', 'A city after a flood', 'Help Across Communities', 'After a flood, Catholic, Jewish and Muslim neighbours offer to rebuild homes together.', [
    C('Welcome the cooperation and serve all who are in need', 100, 'Homes are rebuilt, and neighbours grow in respect.'),
    C('Refuse help from other communities', 20, 'Rebuilding is slower, and goodwill is lost.'),
    C('Help only Catholic families', 10, 'Neighbours in need are left out.'),
  ]),
  D('vocations-decline', 'A diocese', 'Fewer Vocations', 'A bishop reports fewer vocations and asks how to encourage young people to consider priesthood and religious life.', [
    C('Encourage prayer for vocations, good example and patient accompaniment', 100, 'Young people are invited freely and supported in discernment.'),
    C('Pressure young people to enter religious life', 15, 'Some enter without freedom, and vocations suffer.'),
    C('Say vocations no longer matter', 5, 'The diocese stops encouraging vocations.'),
  ]),
  D('marriage-preparation', 'A parish', 'Preparing for Marriage', 'Engaged couples ask for preparation that explains the sacrament of marriage and helps them build a faithful life together.', [
    C('Offer careful preparation rooted in the Church’s teaching on marriage', 100, 'Couples prepare well for a lifelong sacramental marriage.'),
    C('Offer only a short form to sign', 30, 'Couples receive little help.'),
    C('Treat marriage as a private contract with no sacramental meaning', 5, 'The sacrament is misunderstood.'),
  ]),
  D('eucharist-reverence', 'A cathedral', 'Reverence for the Eucharist', 'The cathedral clergy ask how to encourage reverence for the Eucharist, which Catholics believe is the Body and Blood of Christ.', [
    C('Encourage reverent celebration, adoration and worthy reception', 100, 'The faithful approach the Eucharist with deeper faith and reverence.'),
    C('Treat the Eucharist as a mere symbol', 0, 'The Church’s faith in the Real Presence is denied.'),
    C('Discourage the faithful from receiving Communion at all', 20, 'Many are kept from the sacrament without good reason.'),
  ]),
  D('mary-devotion', 'A shrine of Our Lady', 'Devotion to Mary', 'Pilgrims ask whether devotion to Mary is encouraged. Some worry it might distract from Christ.', [
    C('Encourage Marian devotion that leads the faithful to Christ', 100, 'Pilgrims honour Mary and are led closer to her Son.'),
    C('Forbid all devotion to Mary', 10, 'A cherished and orthodox devotion is rejected.'),
    C('Speak of Mary as equal to God', 0, 'The teaching confuses Mary with God.'),
  ]),
  D('saints-canon', 'A cause for canonisation', 'A Cause for Canonisation', 'A diocese asks the Church to examine the life of a holy woman known for charity. The process must be careful.', [
    C('Begin a careful examination of her life, virtues and reputation for holiness', 100, 'The cause proceeds carefully and truthfully.'),
    C('Declare her a saint at once without examination', 15, 'The process is rushed and lacks care.'),
    C('Dismiss the cause because she was poor', 10, 'Holiness is judged by status rather than virtue.'),
  ]),
  D('bible-reading', 'A parish', 'Reading Scripture', 'Lay people ask for help reading Scripture with the Church, in prayer and study.', [
    C('Encourage prayerful reading of Scripture guided by the Church', 100, 'The faithful grow in knowledge and love of God’s word.'),
    C('Discourage lay people from reading Scripture', 10, 'The faithful are kept from a treasure of the faith.'),
    C('Say every private reading is its own authority apart from the Church', 20, 'Confusion arises about how Scripture is understood.'),
  ]),
  D('charity-publicity', 'A charitable appeal', 'Giving Without Show', 'A donor offers a large gift for the poor, but only if his name is displayed prominently everywhere.', [
    C('Accept the gift gratefully, keep the focus on the poor and avoid vanity', 100, 'The poor are helped, and charity is not turned into display.'),
    C('Refuse all gifts unless given anonymously', 40, 'Some help for the poor is lost.'),
    C('Promise any display the donor demands', 30, 'The gift helps, but charity becomes self-promotion.'),
  ]),
  D('disabled-faithful', 'A parish', 'Access to the Church', 'Parishioners with disabilities ask for easier access to Mass and the sacraments.', [
    C('Make the church accessible and welcome them fully', 100, 'They can take part fully in the life of the parish.'),
    C('Tell them to follow Mass from home', 20, 'They are excluded from the parish gathering.'),
    C('Delay the request indefinitely', 30, 'The barriers remain.'),
  ]),
  D('peace-prayer', 'A world in conflict', 'A Day of Prayer for Peace', 'Bishops propose a day of prayer and fasting for peace, inviting all people of good will.', [
    C('Call the day of prayer and fasting for peace', 100, 'Many join in prayer, and the longing for peace is strengthened.'),
    C('Say prayer cannot matter in times of war', 10, 'Hope is discouraged.'),
    C('Use the day to bless one side’s weapons', 5, 'Prayer is turned into support for war.'),
  ]),
  D('curia-reform', 'The Roman Curia', 'Serving the Local Churches', 'Officials ask how the Curia can better serve bishops and local churches, with humility and clarity.', [
    C('Reform procedures so the Curia serves the local churches promptly and humbly', 100, 'Bishops receive clearer and more helpful service.'),
    C('Add more delays and paperwork', 15, 'Local churches wait even longer.'),
    C('Ignore requests from distant dioceses', 10, 'Distant churches feel forgotten.'),
  ]),
  D('conscience', 'A moral question', 'Forming Conscience', 'Young people ask how to form their conscience. They hear many conflicting voices.', [
    C('Teach them to seek truth, pray, and follow a conscience formed by faith and reason', 100, 'They learn to seek what is right with a well-formed conscience.'),
    C('Tell them to follow whatever they feel', 20, 'They are left without guidance.'),
    C('Tell them never to think for themselves', 25, 'They are not helped to grow in moral responsibility.'),
  ]),
  D('funeral-poor', 'A parish', 'A Funeral for the Poor', 'A poor family cannot pay for a funeral. They ask the parish to bury their father with dignity.', [
    C('Give him a dignified Christian funeral without charge', 100, 'The family mourns with dignity, and the parish shows mercy.'),
    C('Refuse until the family pays', 5, 'The family is humiliated in grief.'),
    C('Offer only a hurried burial without prayer', 30, 'The burial happens, but the family feels uncared for.'),
  ]),
  D('unity-east', 'Dialogue with Eastern Churches', 'Brothers in the East', 'Leaders of an Eastern Church ask for closer friendship and mutual respect, while each tradition keeps its heritage.', [
    C('Seek friendship and unity while respecting their liturgical heritage', 100, 'Relations warm, and both sides honour each other’s tradition.'),
    C('Demand that they abandon their traditions', 10, 'The invitation to friendship is turned into offence.'),
    C('Refuse all contact', 20, 'Distance remains.'),
  ]),
  D('catechumens', 'Easter preparation', 'Those Preparing for Baptism', 'Catechumens preparing for baptism at Easter ask for prayer and welcome from the parish.', [
    C('Welcome them, pray for them and prepare them carefully for the sacraments', 100, 'The catechumens are supported and welcomed into the Church.'),
    C('Leave them to prepare alone', 30, 'They receive little guidance.'),
    C('Rush baptism without preparation', 25, 'They enter the sacraments without understanding.'),
  ]),
];
