export interface StoryDay {
  title: string;
  investigator: string;
  traitor: string;
}

export const STORY_DAYS: StoryDay[] = [
  {
    title: 'Dia 1 — A Chegada',
    investigator:
      'Ontem à noite o cofre do anfitrião foi arrombado, no Escritório. Dois dos oito hóspedes são Traidores. Pergunte onde cada um estava: quem mente deixa duas histórias que não cabem no mesmo cômodo.',
    traitor:
      'Você arrombou o cofre no Escritório. No Conselho vão perguntar onde você estava. Converse com todos e descubra que cômodo ficou vazio: esse será o seu álibi. Destrua os rastros que deixou.',
  },
  {
    title: 'Dia 2 — O Lugar Vazio',
    investigator: 'Há uma noite nova para reconstruir. Cruze os álibis outra vez e examine a cena do crime.',
    traitor: 'Há um lugar vazio na mesa e rastros seus pela casa. Limpe o que puder antes do Conselho.',
  },
  {
    title: 'Dia 3 — Máscaras Caem',
    investigator: 'Quem mentiu uma vez terá de mentir de novo. Lembre-se dos votos: eles também são um depoimento.',
    traitor: 'Começaram a comparar versões. Escolha bem quem vai cair no seu lugar.',
  },
  {
    title: 'Dia 4 — O Cerco',
    investigator: 'Restam poucos. Um erro no Conselho de hoje pode ser o último.',
    traitor: 'Restam poucos, e todos olham para todos. Falta pouco.',
  },
  {
    title: 'Dia 5 — A Decisão Final',
    investigator: 'Último Conselho. Se um Traidor sobreviver a esta noite, a mansão é deles.',
    traitor: 'Último Conselho. Sobreviva a ele e a mansão é sua.',
  },
];
