import type { UpdateMeInput } from "../services/api";

const validUsernameUpdate: UpdateMeInput = { username: "runner_one" };
const validLanguageUpdate: UpdateMeInput = { languagePreference: "es" };
const validTeamUpdate: UpdateMeInput = { teamId: "team-1" };

// @ts-expect-error email must not be accepted in profile updates
const invalidEmailUpdate: UpdateMeInput = { email: "runner@example.com" };

// @ts-expect-error city must not be accepted in profile updates
const invalidCityUpdate: UpdateMeInput = { city: "London" };

// @ts-expect-error country must not be accepted in profile updates
const invalidCountryUpdate: UpdateMeInput = { country: "United Kingdom" };

void validUsernameUpdate;
void validLanguageUpdate;
void validTeamUpdate;
void invalidEmailUpdate;
void invalidCityUpdate;
void invalidCountryUpdate;
