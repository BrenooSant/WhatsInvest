import os
import pandas as pd
import pyarrow.parquet as pq
import pyarrow as pa
from cvm_scraper import download_and_extract, find_csv_files, load_bpp_data
from config import CVM_URLS, TEMP_DIR
from utils import normalize_cnpj

def convert_csv_to_parquet():
    parquet_dir = "data_cvm_parquet"
    os.makedirs(parquet_dir, exist_ok=True)

    for url, year in CVM_URLS:
        print(f"Processando ano {year}...")
        # Baixar e extrair
        download_and_extract(url, TEMP_DIR)
        dre_file, bpa_file, dfc_file = find_csv_files(TEMP_DIR, str(year))

        # Função auxiliar para converter CSV em Parquet
        def save_to_parquet(csv_file, parquet_file, columns=None):
            if csv_file and os.path.exists(csv_file):
                print(f"Convertendo {csv_file} para Parquet...")
                try:
                    df = pd.read_csv(csv_file, sep=';', encoding='latin1')
                    # Normalizar CNPJ
                    if 'CNPJ_CIA' in df.columns:
                        df['CNPJ_CIA'] = df['CNPJ_CIA'].str.replace(r'[\.\-/]', '', regex=True)
                    # Converter datas
                    if 'DT_FIM_EXERC' in df.columns:
                        df['DT_FIM_EXERC'] = pd.to_datetime(df['DT_FIM_EXERC'], errors='coerce')
                    # Selecionar colunas, se especificadas
                    if columns and set(columns).issubset(df.columns):
                        df = df[columns]
                    # Converter para Parquet
                    table = pa.Table.from_pandas(df, preserve_index=False)
                    pq.write_table(table, parquet_file)
                    print(f"Arquivo Parquet salvo em {parquet_file}")
                except Exception as e:
                    print(f"Erro ao converter {csv_file}: {str(e)}")

        # Converter arquivos
        columns_to_keep = ['CNPJ_CIA', 'DT_FIM_EXERC', 'DS_CONTA', 'VL_CONTA', 'ORDEM_EXERC']
        if dre_file:
            save_to_parquet(dre_file, os.path.join(parquet_dir, f"dre_{year}.parquet"), columns_to_keep)
        if bpa_file:
            save_to_parquet(bpa_file, os.path.join(parquet_dir, f"bpa_{year}.parquet"), columns_to_keep)
        if dfc_file:
            save_to_parquet(dfc_file, os.path.join(parquet_dir, f"dfc_{year}.parquet"), columns_to_keep)

        # Converter BPP, se existir
        for file_name in os.listdir(TEMP_DIR):
            if "bpp_con" in file_name.lower() and str(year) in file_name:
                bpp_file = os.path.join(TEMP_DIR, file_name)
                save_to_parquet(bpp_file, os.path.join(parquet_dir, f"bpp_{year}.parquet"), columns_to_keep)
                break

        # Limpar diretório temporário
        if os.path.exists(TEMP_DIR):
            import shutil
            shutil.rmtree(TEMP_DIR, ignore_errors=True)
            print(f"Diretório temporário {TEMP_DIR} limpo")

if __name__ == "__main__":
    convert_csv_to_parquet()