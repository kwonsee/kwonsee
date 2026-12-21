from abc import ABC, abstractmethod

import pandas as pd
from sklearn.pipeline import Pipeline

from spokes.titanic.domain.entities.processing_model import (
     PredictRequest,
     PredictResult,
     TitanicModel,
)


class predictService(ABC):
    
     @abstractmethod
     def predict(self, data: PredictRequest) -> PredictResult:
         ...
         
         
     @abstractmethod  
     def train(self) -> Pipeline:
        ...
        
        
     @abstractmethod
     def to_frame(self, passengers: list[TitanicModel]) -> pd.DataFrame:
        ...