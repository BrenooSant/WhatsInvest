import os
import pyarrow.parquet as pq
import pandas as pd
from config import TEMP_DIR

def load_csv_data(dre_file: str, bpa_file: str, dfc_file: str = None, bpp_file: str = None):
    """
    Carrega dados de arquivos Parquet (DRE, BPA, DFC, BPP).
    Retorna DataFrames correspondentes ou None se os arquivos não existirem.
    """
    dfs = {}
    def read_parquet(file_path):
        if file_path and os.path.exists(file_path):
            try:
                table = pq.read_table(file_path, columns=['CNPJ_CIA', 'DT_FIM_EXERC', 'DS_CONTA', 'VL_CONTA', 'ORDEM_EXERC'])
                return table.to_pandas()
            except Exception as e:
                print(f"Erro ao ler arquivo Parquet {file_path}: {str(e)}")
                return None
        return None

    dfs['dre'] = read_parquet(dre_file)
    dfs['bpa'] = read_parquet(bpa_file)
    dfs['dfc'] = read_parquet(dfc_file)
    dfs['bpp'] = read_parquet(bpp_file)
    print(f"Arquivos carregados: DRE={dre_file}, BPA={bpa_file}, DFC={dfc_file}, BPP={bpp_file}")
    return dfs.get('dre'), dfs.get('bpa'), dfs.get('dfc'), dfs.get('bpp')

def load_bpp_data(bpp_file: str) -> pd.DataFrame:
    """
    Carrega dados do BPP a partir de um arquivo Parquet.
    Retorna um DataFrame vazio se o arquivo não existir.
    """
    if bpp_file and os.path.exists(bpp_file):
        try:
            return pq.read_table(bpp_file, columns=['CNPJ_CIA', 'DT_FIM_EXERC', 'DS_CONTA', 'VL_CONTA']).to_pandas()
        except Exception as e:
            print(f"Erro ao ler arquivo Parquet {bpp_file}: {str(e)}")
    return pd.DataFrame()

def find_parquet_files(year: str):
    """
    Localiza arquivos Parquet no diretório data_cvm_parquet para um dado ano.
    Retorna caminhos dos arquivos ou None se não existirem.
    """
    parquet_dir = "data_cvm_parquet"
    dre_file = os.path.join(parquet_dir, f"dre_{year}.parquet") if os.path.exists(os.path.join(parquet_dir, f"dre_{year}.parquet")) else None
    bpa_file = os.path.join(parquet_dir, f"bpa_{year}.parquet") if os.path.exists(os.path.join(parquet_dir, f"bpa_{year}.parquet")) else None
    dfc_file = os.path.join(parquet_dir, f"dfc_{year}.parquet") if os.path.exists(os.path.join(parquet_dir, f"dfc_{year}.parquet")) else None
    bpp_file = os.path.join(parquet_dir, f"bpp_{year}.parquet") if os.path.exists(os.path.join(parquet_dir, f"bpp_{year}.parquet")) else None
    print(f"Arquivos Parquet encontrados para {year}: DRE={dre_file}, BPA={bpa_file}, DFC={dfc_file}, BPP={bpp_file}")
    return dre_file, bpa_file, dfc_file, bpp_file