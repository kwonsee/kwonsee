from abc import ABC, abstractmethod

from backend.spokes.workspace.titanic.domain.entities.processing_model import (
    FeatureProfile,
    PreprocessRequest,
    PreprocessResult,
    TestPassenger,
    TitanicSummary,
    TrainPassenger,
)


class TitanicService(ABC):
    
    @abstractmethod
    def extract_train_data(self) -> list[dict[str, str]]:
         ...
    
    
    @abstractmethod
    def extract_test_data(self) -> list[dict[str, str]]:     
         ...
         
         
    @abstractmethod
    def calc_train_survival_rate(self, train_data: list[dict[str, str]]) -> float:
         ...
         
         
    @abstractmethod
    def extract_test_data_with_survival_rate(self) -> list[TestPassenger]:
        ...
        
        
    @abstractmethod
    def to_test_passenger(self, row: dict[str, str], survival_rate: float) -> TestPassenger:
        ...
        
        
    @abstractmethod
    def extract_train_passengers(self) -> list[TrainPassenger]:
        ...
        
        
    @abstractmethod
    def to_train_passenger(self, row: dict[str, str]) -> TrainPassenger:
       ... 
        
        
    @abstractmethod  
    def get_summary(self) -> TitanicSummary:
        ...
        
        
    @abstractmethod
    def get_feature_profiles(self) -> list[FeatureProfile]:
        ...
        
        
    @abstractmethod    
    def preprocess(self, request: PreprocessRequest) -> PreprocessResult:
        ...
        
        
    @abstractmethod  
    def to_feature_values(
            self, p: TrainPassenger, treatments: dict[str, str | None], stats: dict
        ) -> dict[str, int | float | str | None]:
        ...
        
        
    @abstractmethod   
    def calc_iqr_outliers(self, values: list[float]) -> tuple[int, float, float]:
        ...