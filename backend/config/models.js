const baseURL = process.env.MODEL_BASE_URL;

export const modelEndpoints = {
  drl: `${baseURL}:${process.env.DRL_MODEL_PORT}/predict`,
  chembert: `${baseURL}:${process.env.CHEMBERT_PORT}/predict-chembert`,
  tumor: `${baseURL}:${process.env.TUMOR_MODEL_PORT}/api/tumor-action`,
  protein: `${baseURL}:${process.env.PROTEIN_MODEL_PORT}/predict`,
  chemical: `${baseURL}:${process.env.CHEMICAL_MODEL_PORT}/process`
};