module {
  type OldActor = {};
  type NewActor = {
    var config : {
      daPercentage : Float;
    };
  };

  public func run(old : OldActor) : NewActor {
    {
      var config = {
        daPercentage = 35.0;
      };
    };
  };
};
