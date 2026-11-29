// Fake people and calls for the static demo. Nobody here is real.
// To move a person, change homeLat / homeLon (copy them from Google Maps: right-click a roof).

const DEMO_PEOPLE = [
  // ---------- Žilinský kraj (the flood simulation along the Váh is here) ----------
  { kraj: 'Žilinský', deviceId: 100142, name: 'Mária Kováčová', age: 78, disability: 'Vozíčkar', needs: 'Na znesenie vozíka treba dvoch ľudí.', housing: 'byt', houseAddress: 'Na Starom Hrade 12, Žilina-Budatín', floor: 4, lift: false, stairs: false, contactName: 'Peter Kováč (syn)', contactPhone: '+421900000142', homeLat: 49.2400, homeLon: 18.7350 },
  { kraj: 'Žilinský', deviceId: 100087, name: 'Ján Horváth', age: 64, disability: 'Zrakové postihnutie', needs: 'Nevidiaci, má vodiaceho psa Baryho.', housing: 'dom', houseAddress: 'Hlavná 3, Považský Chlmec', floor: 0, lift: false, stairs: true, contactName: 'Jana Horváthová (manželka)', contactPhone: '+421900000087', homeLat: 49.2405, homeLon: 18.7000 },
  { kraj: 'Žilinský', deviceId: 100311, name: 'Tomáš Novák', age: 31, disability: 'Vozíčkar', needs: 'Elektrický vozík, spolu asi 120 kg.', housing: 'dom', houseAddress: 'Pri Váhu 7, Teplička nad Váhom', floor: 1, lift: false, stairs: false, contactName: 'Lenka Nováková (sestra)', contactPhone: '+421900000311', homeLat: 49.2200, homeLon: 18.7950 },
  { kraj: 'Žilinský', deviceId: 100203, name: 'Eva Szabóová', age: 52, disability: 'Ležiaci pacient', needs: 'Potrebuje nosidlá a kyslíkový koncentrátor.', housing: 'dom', houseAddress: 'Divinská 5, Divinka', floor: 0, lift: false, stairs: false, contactName: 'Imre Szabó (manžel)', contactPhone: '+421900000203', homeLat: 49.2500, homeLon: 18.6600 },
  { kraj: 'Žilinský', deviceId: 100054, name: 'Zuzana Baranová', age: 85, disability: 'Obmedzená pohyblivosť', needs: 'Chodí s chodítkom, na schodoch je pomalá.', housing: 'dom', houseAddress: 'Nábrežná 40, Bytča', floor: 0, lift: false, stairs: true, contactName: 'Martin Baran (vnuk)', contactPhone: '+421900000054', homeLat: 49.2300, homeLon: 18.6000 },
  { kraj: 'Žilinský', deviceId: 100019, name: 'Helena Tóthová', age: 90, disability: 'Kognitívne postihnutie', needs: 'Demencia, cudzím nemusí otvoriť.', housing: 'dom', houseAddress: 'Hradná 61, Strečno', floor: 1, lift: false, stairs: true, contactName: 'Pavol Tóth (syn)', contactPhone: '+421900000019', homeLat: 49.1950, homeLon: 18.8400 },
  { kraj: 'Žilinský', deviceId: 100230, name: 'Peter Lukáč', age: 23, disability: 'Vozíčkar', needs: 'Mechanický vozík, presadne sa sám.', housing: 'byt', houseAddress: 'Kúpeľná 9, Varín', floor: 2, lift: true, stairs: false, contactName: 'Monika Lukáčová (mama)', contactPhone: '+421900000230', homeLat: 49.2050, homeLon: 18.8300 },
  { kraj: 'Žilinský', deviceId: 100176, name: 'Milan Varga', age: 47, disability: 'Sluchové postihnutie', needs: 'Nepočujúci, komunikujte písaním.', housing: 'byt', houseAddress: 'Mariánske námestie 20, Žilina', floor: 3, lift: false, stairs: true, contactName: 'Ivana Vargová (manželka)', contactPhone: '+421900000176', homeLat: 49.2236, homeLon: 18.7402 },
  { kraj: 'Žilinský', deviceId: 100098, name: 'Anna Molnárová', age: 70, disability: 'Zrakové postihnutie', needs: 'Slabozraká, žije sama.', housing: 'byt', houseAddress: 'Vlčince II 2, Žilina', floor: 7, lift: true, stairs: true, contactName: 'Ladislav Molnár (brat)', contactPhone: '+421900000098', homeLat: 49.2085, homeLon: 18.7560 },
  { kraj: 'Žilinský', deviceId: 100265, name: 'Jozef Kmeť', age: 58, disability: 'Obmedzená pohyblivosť', needs: 'Amputovaná noha, chodí o barlách.', housing: 'byt', houseAddress: 'Hliny V 14, Žilina', floor: 4, lift: false, stairs: true, contactName: 'Mária Kmeťová (manželka)', contactPhone: '+421900000265', homeLat: 49.2185, homeLon: 18.7470 },
  { kraj: 'Žilinský', deviceId: 100288, name: 'Róbert Gál', age: 40, disability: 'Kognitívne postihnutie', needs: 'Autizmus, sirény a dav ho stresujú.', housing: 'byt', houseAddress: 'Solinky 18, Žilina', floor: 5, lift: true, stairs: true, contactName: 'Edita Gálová (mama)', contactPhone: '+421900000288', homeLat: 49.2050, homeLon: 18.7400 },
  { kraj: 'Žilinský', deviceId: 100156, name: 'Lucia Hudáková', age: 34, disability: 'Sluchové postihnutie', needs: 'Nepočujúca, má 4-ročné dieťa.', housing: 'dom', houseAddress: 'Bánovská 8, Žilina-Bánová', floor: 0, lift: false, stairs: true, contactName: 'Marek Hudák (partner)', contactPhone: '+421900000156', homeLat: 49.1950, homeLon: 18.7230 },
  { kraj: 'Žilinský', deviceId: 100007, name: 'Viera Šimková', age: 81, disability: 'Ležiaci pacient', needs: 'Nosidlá, opatrovateľka chodí ráno.', housing: 'dom', houseAddress: 'Hurbanova 112, Martin', floor: 0, lift: false, stairs: false, contactName: 'Soňa Šimková (dcéra)', contactPhone: '+421900000007', homeLat: 49.0665, homeLon: 18.9230 },
  { kraj: 'Žilinský', deviceId: 100121, name: 'Katarína Benková', age: 66, disability: 'Vozíčkar', needs: '', housing: 'byt', houseAddress: 'Litovelská 33, Kysucké Nové Mesto', floor: 2, lift: true, stairs: false, contactName: 'Dušan Benko (manžel)', contactPhone: '+421900000121', homeLat: 49.3000, homeLon: 18.7850 },

  // ---------- Bratislavský kraj ----------
  { kraj: 'Bratislavský', deviceId: 200101, name: 'Ondrej Bielik', age: 72, disability: 'Vozíčkar', needs: 'Bez výťahu ho treba zniesť, 2 osoby.', housing: 'byt', houseAddress: 'Romanova 21, Bratislava-Petržalka', floor: 6, lift: false, stairs: false, contactName: 'Silvia Bieliková (dcéra)', contactPhone: '+421900000201', homeLat: 48.1236, homeLon: 17.1102 },
  { kraj: 'Bratislavský', deviceId: 200102, name: 'Alžbeta Lesná', age: 88, disability: 'Obmedzená pohyblivosť', needs: 'Chodítko, žije sama.', housing: 'byt', houseAddress: 'Tomášikova 14, Bratislava-Ružinov', floor: 3, lift: true, stairs: true, contactName: 'Juraj Lesný (syn)', contactPhone: '+421900000202', homeLat: 48.1578, homeLon: 17.1690 },
  { kraj: 'Bratislavský', deviceId: 200103, name: 'Marek Polák', age: 29, disability: 'Zrakové postihnutie', needs: 'Nevidiaci, orientuje sa podľa hlasu.', housing: 'byt', houseAddress: 'Karloveská 40, Bratislava-Karlova Ves', floor: 2, lift: true, stairs: true, contactName: 'Eva Poláková (mama)', contactPhone: '+421900000203', homeLat: 48.1550, homeLon: 17.0582 },
  { kraj: 'Bratislavský', deviceId: 200104, name: 'Gabriela Hronská', age: 57, disability: 'Ležiaci pacient', needs: 'Nosidlá, závislá od kyslíka.', housing: 'dom', houseAddress: 'Holubyho 9, Pezinok', floor: 0, lift: false, stairs: false, contactName: 'Ivan Hronský (manžel)', contactPhone: '+421900000204', homeLat: 48.2888, homeLon: 17.2662 },

  // ---------- Trnavský kraj ----------
  { kraj: 'Trnavský', deviceId: 200201, name: 'Štefan Mráz', age: 81, disability: 'Obmedzená pohyblivosť', needs: 'Po operácii bedrového kĺbu.', housing: 'dom', houseAddress: 'Hospodárska 22, Trnava', floor: 0, lift: false, stairs: true, contactName: 'Anna Mrázová (dcéra)', contactPhone: '+421900000211', homeLat: 48.3772, homeLon: 17.5885 },
  { kraj: 'Trnavský', deviceId: 200202, name: 'Renáta Kollárová', age: 45, disability: 'Vozíčkar', needs: 'Elektrický vozík.', housing: 'byt', houseAddress: 'Winterova 30, Piešťany', floor: 1, lift: false, stairs: false, contactName: 'Pavol Kollár (manžel)', contactPhone: '+421900000212', homeLat: 48.5938, homeLon: 17.8272 },
  { kraj: 'Trnavský', deviceId: 200203, name: 'Ladislav Nagy', age: 69, disability: 'Sluchové postihnutie', needs: 'Nepočuje zvonček, treba klopať silno.', housing: 'dom', houseAddress: 'Hlavná 51, Dunajská Streda', floor: 0, lift: false, stairs: true, contactName: 'Erika Nagyová (dcéra)', contactPhone: '+421900000213', homeLat: 47.9932, homeLon: 17.6182 },
  { kraj: 'Trnavský', deviceId: 200204, name: 'Oľga Šimeková', age: 92, disability: 'Kognitívne postihnutie', needs: 'Demencia, môže sa báť cudzích.', housing: 'dom', houseAddress: 'Mierové námestie 4, Galanta', floor: 0, lift: false, stairs: true, contactName: 'Peter Šimek (vnuk)', contactPhone: '+421900000214', homeLat: 48.1902, homeLon: 17.7275 },

  // ---------- Trenčiansky kraj ----------
  { kraj: 'Trenčiansky', deviceId: 200301, name: 'Pavol Hudec', age: 63, disability: 'Vozíčkar', needs: 'Nemôže sa presadnúť sám.', housing: 'byt', houseAddress: 'Soblahovská 18, Trenčín', floor: 5, lift: true, stairs: false, contactName: 'Iveta Hudecová (manželka)', contactPhone: '+421900000221', homeLat: 48.8942, homeLon: 18.0446 },
  { kraj: 'Trenčiansky', deviceId: 200302, name: 'Jana Kubišová', age: 76, disability: 'Zrakové postihnutie', needs: 'Slabozraká, má mačku.', housing: 'dom', houseAddress: 'Košovská 12, Prievidza', floor: 0, lift: false, stairs: true, contactName: 'Michal Kubiš (syn)', contactPhone: '+421900000222', homeLat: 48.7742, homeLon: 18.6282 },
  { kraj: 'Trenčiansky', deviceId: 200303, name: 'Miroslav Gajdoš', age: 38, disability: 'Kognitívne postihnutie', needs: 'Potrebuje pokojnú komunikáciu.', housing: 'byt', houseAddress: 'Centrum 7, Považská Bystrica', floor: 4, lift: true, stairs: true, contactName: 'Mária Gajdošová (mama)', contactPhone: '+421900000223', homeLat: 49.1152, homeLon: 18.4482 },
  { kraj: 'Trenčiansky', deviceId: 200304, name: 'Terézia Babičová', age: 84, disability: 'Ležiaci pacient', needs: 'Nosidlá, opatrovateľka večer.', housing: 'dom', houseAddress: 'Hurbanova 3, Nové Mesto nad Váhom', floor: 0, lift: false, stairs: false, contactName: 'Zuzana Babičová (dcéra)', contactPhone: '+421900000224', homeLat: 48.7572, homeLon: 17.8302 },

  // ---------- Nitriansky kraj ----------
  { kraj: 'Nitriansky', deviceId: 200401, name: 'Imrich Kovács', age: 74, disability: 'Obmedzená pohyblivosť', needs: 'Barle, pomalý.', housing: 'dom', houseAddress: 'Palárikova 15, Komárno', floor: 0, lift: false, stairs: true, contactName: 'Katalin Kovácsová (manželka)', contactPhone: '+421900000231', homeLat: 47.7632, homeLon: 18.1292 },
  { kraj: 'Nitriansky', deviceId: 200402, name: 'Daniela Krajčírová', age: 41, disability: 'Vozíčkar', needs: 'Má 2 deti (6 a 9 rokov).', housing: 'byt', houseAddress: 'Štúrova 60, Nitra', floor: 3, lift: false, stairs: false, contactName: 'Roman Krajčír (manžel)', contactPhone: '+421900000232', homeLat: 48.3072, homeLon: 18.0872 },
  { kraj: 'Nitriansky', deviceId: 200403, name: 'Vojtech Bartoš', age: 68, disability: 'Sluchové postihnutie', needs: 'Nepočujúci, číta z pier.', housing: 'byt', houseAddress: 'Hlavné námestie 9, Nové Zámky', floor: 2, lift: true, stairs: true, contactName: 'Eva Bartošová (dcéra)', contactPhone: '+421900000233', homeLat: 47.9862, homeLon: 18.1622 },
  { kraj: 'Nitriansky', deviceId: 200404, name: 'Helena Fabová', age: 79, disability: 'Zrakové postihnutie', needs: 'Nevidiaca, žije sama.', housing: 'dom', houseAddress: 'Sv. Michala 5, Levice', floor: 0, lift: false, stairs: true, contactName: 'Jozef Faba (syn)', contactPhone: '+421900000234', homeLat: 48.2152, homeLon: 18.6072 },

  // ---------- Banskobystrický kraj ----------
  { kraj: 'Banskobystrický', deviceId: 200501, name: 'Rudolf Kráľ', age: 66, disability: 'Vozíčkar', needs: 'Elektrický vozík, ťažký.', housing: 'byt', houseAddress: 'Tatranská 30, Banská Bystrica', floor: 8, lift: true, stairs: false, contactName: 'Lucia Kráľová (dcéra)', contactPhone: '+421900000241', homeLat: 48.7362, homeLon: 19.1462 },
  { kraj: 'Banskobystrický', deviceId: 200502, name: 'Margita Oravcová', age: 87, disability: 'Obmedzená pohyblivosť', needs: 'Chodítko, cukrovka.', housing: 'dom', houseAddress: 'Môťovská 17, Zvolen', floor: 0, lift: false, stairs: true, contactName: 'Peter Oravec (syn)', contactPhone: '+421900000242', homeLat: 48.5762, homeLon: 19.1252 },
  { kraj: 'Banskobystrický', deviceId: 200503, name: 'Tibor Szűcs', age: 52, disability: 'Kognitívne postihnutie', needs: 'Po mozgovej príhode, ťažko hovorí.', housing: 'dom', houseAddress: 'Vajanského 4, Lučenec', floor: 0, lift: false, stairs: true, contactName: 'Ilona Szűcsová (manželka)', contactPhone: '+421900000243', homeLat: 48.3312, homeLon: 19.6672 },
  { kraj: 'Banskobystrický', deviceId: 200504, name: 'Anna Hrušková', age: 33, disability: 'Zrakové postihnutie', needs: 'Nevidiaca, vodiaci pes Ája.', housing: 'byt', houseAddress: 'Školská 11, Brezno', floor: 1, lift: false, stairs: true, contactName: 'Milan Hruška (otec)', contactPhone: '+421900000244', homeLat: 48.8062, homeLon: 19.6382 },

  // ---------- Prešovský kraj ----------
  { kraj: 'Prešovský', deviceId: 200601, name: 'Ján Fedor', age: 71, disability: 'Ležiaci pacient', needs: 'Nosidlá, po mŕtvici.', housing: 'dom', houseAddress: 'Sabinovská 40, Prešov', floor: 0, lift: false, stairs: false, contactName: 'Mária Fedorová (manželka)', contactPhone: '+421900000251', homeLat: 48.9982, homeLon: 21.2392 },
  { kraj: 'Prešovský', deviceId: 200602, name: 'Veronika Tkáčová', age: 26, disability: 'Vozíčkar', needs: 'Mechanický vozík, samostatná.', housing: 'byt', houseAddress: 'Mnoheľova 12, Poprad', floor: 2, lift: true, stairs: false, contactName: 'Jozef Tkáč (brat)', contactPhone: '+421900000252', homeLat: 49.0592, homeLon: 20.2972 },
  { kraj: 'Prešovský', deviceId: 200603, name: 'Michal Dzurko', age: 83, disability: 'Sluchové postihnutie', needs: 'Takmer nepočuje.', housing: 'dom', houseAddress: 'Radničné námestie 20, Bardejov', floor: 0, lift: false, stairs: true, contactName: 'Anna Dzurková (dcéra)', contactPhone: '+421900000253', homeLat: 49.2922, homeLon: 21.2762 },
  { kraj: 'Prešovský', deviceId: 200604, name: 'Božena Hudáková', age: 77, disability: 'Obmedzená pohyblivosť', needs: 'Palica, slabé srdce.', housing: 'byt', houseAddress: 'Mierová 35, Humenné', floor: 4, lift: false, stairs: true, contactName: 'Štefan Hudák (syn)', contactPhone: '+421900000254', homeLat: 48.9372, homeLon: 21.9062 },

  // ---------- Košický kraj ----------
  { kraj: 'Košický', deviceId: 200701, name: 'Ernest Balogh', age: 69, disability: 'Vozíčkar', needs: 'Treba 2 ľudí na schody.', housing: 'byt', houseAddress: 'Moldavská 22, Košice', floor: 3, lift: false, stairs: false, contactName: 'Edita Baloghová (manželka)', contactPhone: '+421900000261', homeLat: 48.7202, homeLon: 21.2582 },
  { kraj: 'Košický', deviceId: 200702, name: 'Klára Jurková', age: 90, disability: 'Kognitívne postihnutie', needs: 'Demencia, môže blúdiť.', housing: 'dom', houseAddress: 'Kapušianska 8, Michalovce', floor: 0, lift: false, stairs: true, contactName: 'Pavol Jurko (syn)', contactPhone: '+421900000262', homeLat: 48.7542, homeLon: 21.9192 },
  { kraj: 'Košický', deviceId: 200703, name: 'Dominik Vasiľ', age: 19, disability: 'Zrakové postihnutie', needs: 'Slabozraký, študent.', housing: 'byt', houseAddress: 'Letná 15, Spišská Nová Ves', floor: 5, lift: true, stairs: true, contactName: 'Iveta Vasiľová (mama)', contactPhone: '+421900000263', homeLat: 48.9442, homeLon: 20.5662 },
  { kraj: 'Košický', deviceId: 200704, name: 'Irena Sokolová', age: 74, disability: 'Ležiaci pacient', needs: 'Nosidlá, polohovacia posteľ.', housing: 'dom', houseAddress: 'Šafárikova 2, Rožňava', floor: 0, lift: false, stairs: false, contactName: 'Marek Sokol (syn)', contactPhone: '+421900000264', homeLat: 48.6612, homeLon: 20.5322 },
];

// Calls that already exist when the demo starts.
// minutesAgo = when the call came in. helpers = names of responders already on the way.
const DEMO_ALERTS = [
  { deviceId: 100265, type: 'sos', status: 'active', channel: 'satellite', minutesAgo: 7, helpers: [] },
  { deviceId: 100156, type: 'sos', status: 'active', channel: 'sms', minutesAgo: 3, helpers: [] },
  { deviceId: 100176, type: 'sos', status: 'active', channel: 'wifi', minutesAgo: 12, helpers: ['Martin Hruška (HaZZ Žilina)'] },

  { deviceId: 200101, type: 'sos', status: 'active', channel: 'satellite', minutesAgo: 4, helpers: [] },
  { deviceId: 200104, type: 'sos', status: 'active', channel: 'sms', minutesAgo: 9, helpers: ['Lenka Šulcová (HaZZ Bratislava)'] },

  { deviceId: 200202, type: 'sos', status: 'active', channel: 'wifi', minutesAgo: 5, helpers: [] },
  { deviceId: 200204, type: 'sos', status: 'active', channel: 'satellite', minutesAgo: 14, helpers: ['Igor Benko (HaZZ Trnava)'] },

  { deviceId: 200301, type: 'sos', status: 'active', channel: 'sms', minutesAgo: 6, helpers: [] },
  { deviceId: 200304, type: 'sos', status: 'active', channel: 'satellite', minutesAgo: 2, helpers: [] },

  { deviceId: 200401, type: 'sos', status: 'active', channel: 'satellite', minutesAgo: 8, helpers: [] },
  { deviceId: 200402, type: 'sos', status: 'active', channel: 'wifi', minutesAgo: 15, helpers: ['Tomáš Dobrota (HaZZ Nitra)'] },

  { deviceId: 200501, type: 'sos', status: 'active', channel: 'sms', minutesAgo: 3, helpers: [] },
  { deviceId: 200503, type: 'sos', status: 'active', channel: 'satellite', minutesAgo: 11, helpers: ['Eva Michalová (HaZZ Banská Bystrica)'] },

  { deviceId: 200601, type: 'sos', status: 'active', channel: 'satellite', minutesAgo: 5, helpers: [] },
  { deviceId: 200604, type: 'sos', status: 'active', channel: 'sms', minutesAgo: 13, helpers: ['Patrik Ondo (HaZZ Prešov)'] },

  { deviceId: 200701, type: 'sos', status: 'active', channel: 'wifi', minutesAgo: 4, helpers: [] },
  { deviceId: 200704, type: 'sos', status: 'active', channel: 'satellite', minutesAgo: 10, helpers: ['Jana Kováčová (HaZZ Košice)'] },
];

// Sample flood area along the Váh around Žilina, same shape as the real backend used.
const DEMO_FLOOD_NAME = 'Povodeň – rieka Váh, Žilina (simulácia)';
const DEMO_FLOOD_AREA = [
  [49.1820, 18.8650],
  [49.2120, 18.8350],
  [49.2280, 18.8000],
  [49.2420, 18.7750],
  [49.2460, 18.7400],
  [49.2480, 18.7000],
  [49.2580, 18.6600],
  [49.2400, 18.6000],
  [49.2320, 18.5550],
  [49.2140, 18.5520],
  [49.2260, 18.6000],
  [49.2430, 18.6600],
  [49.2340, 18.7000],
  [49.2280, 18.7400],
  [49.2200, 18.7700],
  [49.2100, 18.7950],
  [49.1980, 18.8250],
  [49.1700, 18.8550],
];
