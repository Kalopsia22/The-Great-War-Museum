export type WarPeriod = 'ww1' | 'interwar' | 'ww2' | 'aftermath';

export type Theatre =
  | 'Western Front'
  | 'Eastern Front'
  | 'Gallipoli & Middle East'
  | 'Italian Front'
  | 'North Africa & Mediterranean'
  | 'Atlantic & Naval'
  | 'Pacific & Asia'
  | 'Home Front & Diplomacy'
  | 'Global';

export type PublicationStatus =
  | 'Draft'
  | 'Under Research'
  | 'Under Review'
  | 'Verified'
  | 'Published';

export type VisualClassification =
  | 'Curatorial Architectural Study (AI-Generated Illustration)'
  | 'Documentary Visual Reconstruction (AI-Generated Illustration)'
  | 'Procedural 3D Technical Reconstruction'
  | 'Archival Conservation Representation';

export type CertaintyLevel =
  | 'documented'
  | 'approximate'
  | 'disputed'
  | 'reconstructed';

export interface HistoricalSource {
  id: string;
  institution: string;
  title: string;
  referenceCode: string;
  year: string;
  url: string;
  rights: string;
  verificationStatus: 'Verified Institutional Source' | 'Established Academic Reference';
  scope: string;
}

export interface TimelineEvent {
  id: string;
  year: number;
  month: number; // 1-12
  dateLabel: string;
  isoDate: string;
  title: string;
  period: WarPeriod;
  theatre: Theatre;
  category:
    | 'Diplomacy & Origins'
    | 'Major Battle'
    | 'Strategic Offensive'
    | 'Naval & Air'
    | 'Home Front & Society'
    | 'Atrocity & Human Cost'
    | 'Turning Point'
    | 'Surrender & Settlement';
  countries: string[];
  locationName: string;
  coordinates: [number, number]; // [lng, lat]
  summary: string;
  historicalContext: string;
  keyParticipants: string[];
  significance: string;
  supportingEvidence: string;
  sourceIds: string[];
  relatedBattleId?: string;
  relatedPersonIds?: string[];
  relatedDocumentIds?: string[];
  relatedEventIds?: string[];
  status?: PublicationStatus;
  isLocalDraft?: boolean;
}

export interface CampaignPhase {
  phaseNumber: number;
  dateRange: string;
  title: string;
  description: string;
  mapFocus: [number, number];
  certainty: CertaintyLevel;
}

export interface BattleRecord {
  id: string;
  title: string;
  subtitle: string;
  period: 'ww1' | 'ww2';
  dateRange: string;
  startYear: number;
  endYear: number;
  theatre: Theatre;
  locationName: string;
  coordinates: [number, number];
  heroImageKey: string;
  overview: string;
  strategicContext: string;
  participatingNations: string[];
  formations: string[];
  commanders: { name: string; affiliation: string; personId?: string }[];
  militaryStrategy: string;
  weaponsAndTechIds: string[];
  phases: CampaignPhase[];
  humanImpact: string;
  outcomes: string;
  casualties: {
    summary: string;
    definitionNote: string;
    sourceId: string;
  };
  historiographicalNote: string;
  relatedEventIds: string[];
  relatedDocumentIds: string[];
  relatedBattleIds: string[];
  sourceIds: string[];
}

export type PersonCategory =
  | 'Political Leader'
  | 'Military Commander'
  | 'Soldier & Witness'
  | 'Resistance Member'
  | 'Diplomat'
  | 'Scientist & Engineer'
  | 'Journalist & Photographer'
  | 'Civilian & Survivor';

export interface PersonProfile {
  id: string;
  fullName: string;
  lifespan: string;
  nationality: string;
  category: PersonCategory;
  role: string;
  periods: WarPeriod[];
  biography: string;
  majorDecisions: string[];
  historicalSignificance: string;
  historiographicalNote: string;
  relatedBattleIds: string[];
  relatedEventIds: string[];
  relatedDocumentIds: string[];
  relatedPeopleIds: string[];
  sourceIds: string[];
  portraitImageKey?: string;
}

export type Model3DType =
  | 'brodie_helmet'
  | 'enigma_cipher'
  | 'trench_periscope'
  | 'mark_iv_tank'
  | 'spitfire_wing'
  | 'naval_sextant'
  | 'dispatch_case'
  | 'field_howitzer_shell'
  | 'gallipoli_signal_heliograph'
  | 'chain_home_radar'
  | 'stalingrad_field_mortar'
  | 'normandy_landing_craft'
  | 'field_telephone'
  | 'naval_rangefinder'
  | 'desert_sun_compass'
  | 'tank_periscope_sight'
  | 'none';

export interface ArtefactRecord {
  id: string;
  name: string;
  galleryId: string;
  period: WarPeriod;
  yearLabel: string;
  origin: string;
  associatedEntity: string;
  category: string;
  materials: string;
  dimensions: string;
  originalLocation: string;
  provenance: string;
  archivalReference: string;
  significance: string;
  description: string;
  model3DType: Model3DType;
  reconstructionStatus: VisualClassification;
  imageKey?: string;
  relatedBattleIds: string[];
  relatedEventIds: string[];
  sourceIds: string[];
}

export interface TechnologyRecord {
  id: string;
  name: string;
  category:
    | 'Infantry Equipment'
    | 'Artillery'
    | 'Tanks & Armour'
    | 'Aircraft'
    | 'Naval & Submarines'
    | 'Radar & Detection'
    | 'Cryptography'
    | 'Communications'
    | 'Logistics & Engineering'
    | 'Medical Technology';
  period: 'ww1' | 'ww2' | 'both';
  introducedYear: number;
  origin: string;
  summary: string;
  developmentHistory: string;
  technicalProfile: { label: string; value: string }[];
  operationalRole: string;
  historicalConsequences: string;
  linkedArtefactId?: string;
  relatedBattleIds: string[];
  sourceIds: string[];
}

export interface ArchivalDocument {
  id: string;
  title: string;
  dateLabel: string;
  year: number;
  period: WarPeriod;
  mediaType:
    | 'Government Record'
    | 'Military Dispatch'
    | 'Treaty & Diplomatic'
    | 'Letter & Diary'
    | 'Official Report'
    | 'Personal Testimony'
    | 'Photographic Study'
    | 'Cartographic Record';
  creator: string;
  repository: string;
  archivalReference: string;
  rights: string;
  visualClassification: string;
  description: string;
  historicalContext: string;
  archivalSummaryExcerpt: string;
  imageKey?: string;
  relatedEventIds: string[];
  relatedBattleIds: string[];
  relatedPersonIds: string[];
  sourceIds: string[];
}

export interface MuseumGallery {
  id: string;
  number: string;
  title: string;
  periodLabel: string;
  architecturalMood: string;
  wallColorHex: string;
  accentHex: string;
  summary: string;
  curatorialStatement: string;
  artefactIds: string[];
  relatedEventIds: string[];
}

export interface DocumentaryChapter {
  id: string;
  timestamp: string;
  durationSec: number;
  title: string;
  locationName: string;
  coordinates: [number, number];
  caption: string;
  narration: string;
  visualNote: string;
  sourceIds: string[];
}

export interface DocumentaryFilm {
  id: string;
  title: string;
  period: 'ww1' | 'ww2';
  dateSpan: string;
  runtimeLabel: string;
  theatre: Theatre;
  imageKey: string;
  classificationLabel: string;
  synopsis: string;
  relatedBattleId?: string;
  chapters: DocumentaryChapter[];
  sourceIds: string[];
}

export interface LifeTopic {
  id: string;
  title: string;
  category: string;
  periodLabel: string;
  summary: string;
  historicalNarrative: string;
  documentedTestimonyNote: string;
  keyFigures: string;
  isSensitiveMemorial?: boolean;
  relatedDocumentIds: string[];
  sourceIds: string[];
}

export interface AftermathTheme {
  id: string;
  title: string;
  eraLabel: string;
  summary: string;
  analysis: string;
  institutionalOutcomes: string[];
  sourceIds: string[];
}

export interface AtlasLayerVisibility {
  politicalBoundaries: boolean;
  historicalTerritories: boolean;
  frontlines: boolean;
  battleLocations: boolean;
  campaignRoutes: boolean;
  navalEngagements: boolean;
  aerialCampaigns: boolean;
  occupationZones: boolean;
  resistanceMovements: boolean;
  historicalInfrastructure: boolean;
}

export interface KnowledgeNode {
  id: string;
  entityType: 'event' | 'battle' | 'person' | 'artefact' | 'document' | 'technology' | 'source';
  label: string;
  subtitle: string;
  route: string;
}

export interface KnowledgeEdge {
  from: string;
  to: string;
  relation: string;
}

export interface EditorialDraft {
  id: string;
  entityType: 'Timeline Event' | 'Archival Document' | 'Artefact Note';
  title: string;
  dateLabel: string;
  theatre: Theatre;
  period: WarPeriod;
  summary: string;
  sourceReference: string;
  status: PublicationStatus;
  updatedAt: string;
  aiAssistedFlag: boolean;
}
